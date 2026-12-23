import { deliverPaidOrder } from "@/lib/paid-delivery.server";
import {
  isKashPayPaidEvent,
  isKashPayRefundEvent,
  parseKashPayOrder,
  verifyKashPaySignature,
} from "@/lib/kashpay-webhook";

const OK = () => new Response("OK", { status: 200 });
const claimed = new Set<string>();

function claimId(orderId: string): string {
  return `kashpaydone:${orderId}`.slice(0, 100);
}

async function claimKashPayFulfillment(orderId: string): Promise<boolean> {
  const id = claimId(orderId);
  if (claimed.has(id)) return false;
  claimed.add(id);
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("delivery_orders").insert({
      order_id: id,
      items: [{ title: "kashpay-fulfilled", pdf: "not-a-deliverable" }],
    });
    if (error?.code === "23505") return false;
  } catch (error) {
    console.error(
      "[kashpay] fulfillment claim skipped",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
  return true;
}

async function releaseKashPayFulfillment(orderId: string): Promise<void> {
  const id = claimId(orderId);
  claimed.delete(id);
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("delivery_orders").delete().eq("order_id", id);
  } catch (error) {
    console.error(
      "[kashpay] fulfillment claim not released",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
}

/** Verifies a KashPay webhook and delivers a paid order through the shared path. */
export async function handleKashPayWebhook(request: Request): Promise<Response> {
  if (request.method === "GET") return OK();
  const secret = process.env["KASHPAY_WEBHOOK_SECRET"];
  if (!secret) return new Response("Webhook secret is not configured", { status: 503 });
  const raw = await request.text();
  const verified = await verifyKashPaySignature(
    raw,
    request.headers.get("x-kashpay-signature"),
    secret,
  );
  if (!verified) return new Response("Invalid signature", { status: 401 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const order = parseKashPayOrder(body);
  if (isKashPayRefundEvent(order.event)) {
    console.error("[kashpay] refund or chargeback noted", order.id ?? "");
    return OK();
  }
  if (!isKashPayPaidEvent(order.event, order.status)) return OK();
  if (order.products.length === 0) {
    console.error("[kashpay] paid order with no recognised product", order.id ?? "");
    return OK();
  }
  if (order.id) {
    const owned = await claimKashPayFulfillment(order.id);
    if (!owned) return OK();
  }
  try {
    await deliverPaidOrder({
      ...(order.id ? { orderId: order.id } : {}),
      ...(order.email ? { email: order.email } : {}),
      ...(order.name ? { name: order.name } : {}),
      amount: order.amount,
      currency: order.currency || "USD",
      products: order.products,
      tracking: order.tracking,
      platform: "KashPay",
      emailScope: "kashpay-delivery",
      logTag: "kashpay",
    });
  } catch (error) {
    if (order.id) await releaseKashPayFulfillment(order.id);
    console.error(
      "[kashpay] delivery failed",
      error instanceof Error ? error.message : "Unknown failure",
    );
    return new Response("Delivery failed", { status: 500 });
  }
  return OK();
}
