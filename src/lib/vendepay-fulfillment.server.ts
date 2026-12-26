import { deliverPaidOrder } from "@/lib/paid-delivery.server";
import { deliveryFilesFor, productLabel } from "@/lib/mundpay-delivery";
import { hasPendingUtms, mergeTracking } from "@/lib/mundpay-pending-tracking";
import { resolveAdTracking } from "@/lib/meta-ad-lookup";
import { buildUtmifyOrder, sendUtmifyOrder } from "@/lib/utmify-order";
import {
  authorizeVendePayWebhook,
  isVendePayTestPayload,
  parseVendePayOrder,
  utmifyStatusFor,
  type VendePayOrder,
} from "@/lib/vendepay-webhook";

const OK = () => new Response("OK", { status: 200 });
const TEST_OK = () => Response.json({ ok: true, test: true });
const claimed = new Set<string>();

function claimId(orderId: string): string {
  return `vendepay:${orderId}`.slice(0, 100);
}

async function claimVendePayFulfillment(
  orderId: string,
  items: readonly { title: string; pdf: string }[],
): Promise<boolean> {
  const id = claimId(orderId);
  if (claimed.has(id)) return false;
  claimed.add(id);
  try {
    const { claimPaidDelivery } = await import("@/lib/delivery-access.server");
    const owned = await claimPaidDelivery(id, items);
    if (!owned) {
      claimed.delete(id);
      return false;
    }
  } catch (error) {
    console.error(
      "[vendepay] fulfillment claim skipped",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
  return true;
}

async function releaseVendePayFulfillment(orderId: string): Promise<void> {
  const id = claimId(orderId);
  claimed.delete(id);
  try {
    const { releasePaidDelivery } = await import("@/lib/delivery-access.server");
    await releasePaidDelivery(id);
  } catch (error) {
    console.error(
      "[vendepay] fulfillment claim not released",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
}

async function mergedTracking(order: VendePayOrder): Promise<Record<string, string>> {
  let tracking = order.tracking;
  if (order.email && !hasPendingUtms(tracking)) {
    try {
      const { loadPendingTracking } = await import("@/lib/mundpay-pending-tracking.server");
      const stored = await loadPendingTracking(order.email);
      if (stored) tracking = mergeTracking(tracking, stored);
    } catch (error) {
      console.error(
        "[vendepay] pending tracking lookup failed",
        error instanceof Error ? error.message : "Unknown failure",
      );
    }
  }
  return tracking;
}

async function rememberTracking(order: VendePayOrder): Promise<void> {
  if (!order.email || !hasPendingUtms(order.tracking)) return;
  try {
    const { savePendingTracking } = await import("@/lib/mundpay-pending-tracking.server");
    await savePendingTracking(order.email, order.id ?? order.email, order.tracking);
  } catch (error) {
    console.error(
      "[vendepay] pending tracking not saved",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
}

async function forwardUtmify(
  order: VendePayOrder,
  tracking: Record<string, string>,
): Promise<void> {
  const status = utmifyStatusFor(order.kind);
  if (!status || !order.email) return;
  const utmifyToken = process.env["UTMIFY_API_TOKEN"] || process.env["UTMIFYAPIBMGRINGA"];
  if (!utmifyToken) {
    console.error("[vendepay] UTMify skipped; token is not configured");
    return;
  }
  try {
    const kit = order.products.find((product) => product.kind === "tier");
    const trackingForAds = await resolveAdTracking(tracking);
    const now = new Date();
    const payload = buildUtmifyOrder({
      orderId: order.id || `vendepay-${order.email}`,
      email: order.email,
      name: order.name || "Blessed Friend",
      amount: order.amount,
      prayerCount: kit?.kind === "tier" ? kit.count : 0,
      productName: order.products.map(productLabel).join(" + ") || "Paid order",
      platform: "VendePay",
      status,
      approvedAt: now,
      ...(status === "refunded" || status === "chargedback" ? { refundedAt: now } : {}),
      tracking: trackingForAds,
    });
    const result = await sendUtmifyOrder(utmifyToken, payload);
    if (!result.ok) console.error(`[vendepay] UTMify failed [${result.status}]`);
  } catch (error) {
    console.error("[vendepay] UTMify error", error instanceof Error ? error.message : error);
  }
}

/** Verifies a VendePay webhook and delivers a paid order through the shared path. */
export async function handleVendePayWebhook(request: Request): Promise<Response> {
  if (request.method === "GET") return OK();
  const raw = await request.text();
  const denied = await authorizeVendePayWebhook(
    request,
    raw,
    process.env["VENDEPAY_WEBHOOK_SECRET"],
  );
  if (denied) return denied;

  if (!raw.trim()) return TEST_OK();

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  const order = parseVendePayOrder(body);
  if (isVendePayTestPayload(body, order)) return TEST_OK();

  if (order.kind === "waiting_payment" || order.kind === "abandoned" || order.kind === "refused") {
    await rememberTracking(order);
  }

  const tracking = await mergedTracking(order);

  if (order.kind !== "paid") {
    if (order.kind === "refunded" || order.kind === "chargedback") {
      console.error("[vendepay] refund or chargeback noted", order.id ?? "");
    }
    await forwardUtmify(order, tracking);
    return OK();
  }

  if (order.products.length === 0) {
    console.error("[vendepay] paid order with no recognised product", order.id ?? "");
  }

  const items = deliveryFilesFor(order.products);
  if (order.id) {
    const owned = await claimVendePayFulfillment(order.id, items);
    if (!owned) return OK();
  }

  try {
    if (order.products.length > 0) {
      await deliverPaidOrder({
        ...(order.id ? { orderId: order.id } : {}),
        ...(order.email ? { email: order.email } : {}),
        ...(order.name ? { name: order.name } : {}),
        amount: order.amount,
        currency: "USD",
        products: order.products,
        tracking,
        platform: "VendePay",
        emailScope: "vendepay-delivery",
        logTag: "vendepay",
      });
    } else {
      await forwardUtmify(order, tracking);
    }
  } catch (error) {
    if (order.id) await releaseVendePayFulfillment(order.id);
    console.error(
      "[vendepay] delivery failed",
      error instanceof Error ? error.message : "Unknown failure",
    );
    return new Response("Delivery failed", { status: 500 });
  }
  return OK();
}
