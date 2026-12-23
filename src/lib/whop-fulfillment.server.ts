import { extractUtms, fetchWhopUtms, hasAdAttribution } from "@/lib/utmify-order";
import { deliverPaidOrder } from "@/lib/paid-delivery.server";
import {
  isFulfillableWhopEvent,
  isWhopAccountPayment,
  parseWhopPayment,
  verifyWhopSignature,
} from "@/lib/whop-webhook";
import {
  claimWhopFulfillment,
  releaseWhopFulfillment,
  saveWhopPayment,
} from "@/lib/whop-payment-store.server";

const OK = () => new Response("OK", { status: 200 });

function header(request: Request, name: string): string | null {
  return request.headers.get(name);
}

/** Verifies a Whop webhook and delivers every recognised Prism product on it. */
export async function handleWhopWebhook(request: Request): Promise<Response> {
  if (request.method === "GET") return OK();
  const secret = process.env["WHOP_WEBHOOK_SECRET"];
  if (!secret) return new Response("Webhook secret is not configured", { status: 503 });
  const raw = await request.text();
  const verified = await verifyWhopSignature(
    raw,
    {
      id: header(request, "webhook-id"),
      timestamp: header(request, "webhook-timestamp"),
      signature: header(request, "webhook-signature"),
    },
    secret,
  );
  if (!verified) return new Response("Invalid signature", { status: 401 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const { event, payment } = parseWhopPayment(body);
  if (!isFulfillableWhopEvent(event, payment.status)) return OK();
  if (!isWhopAccountPayment(payment.companyIds)) {
    console.error("[whop] ignored payment for a different company");
    return OK();
  }

  if (payment.memberId || payment.paymentMethodId || payment.id) {
    await saveWhopPayment({
      ...(payment.memberId ? { memberId: payment.memberId } : {}),
      ...(payment.paymentMethodId ? { paymentMethodId: payment.paymentMethodId } : {}),
      ...(payment.id ? { paymentId: payment.id } : {}),
      ...(payment.membershipId ? { membershipId: payment.membershipId } : {}),
      ...(payment.email ? { email: payment.email } : {}),
    });
  }

  if (payment.products.length === 0) {
    console.error("[whop] paid order with no recognised product", payment.id ?? "");
    return OK();
  }
  if (payment.id) {
    const claimed = await claimWhopFulfillment(payment.id);
    if (!claimed) return OK();
  }

  try {
    await deliverWhopPayment(body, payment);
  } catch (error) {
    if (payment.id) await releaseWhopFulfillment(payment.id);
    console.error(
      "[whop] delivery failed",
      error instanceof Error ? error.message : "Unknown failure",
    );
    return new Response("Delivery failed", { status: 500 });
  }
  return OK();
}

async function deliverWhopPayment(
  body: unknown,
  payment: ReturnType<typeof parseWhopPayment>["payment"],
): Promise<void> {
  let tracking: Record<string, string> = extractUtms(body);
  if (!hasAdAttribution(tracking)) {
    const fetched = await fetchWhopUtms(payment.id, process.env["WHOP_API_KEY"]);
    tracking = { ...fetched, ...tracking };
  }
  await deliverPaidOrder({
    ...(payment.id ? { orderId: payment.id } : {}),
    ...(payment.email ? { email: payment.email } : {}),
    ...(payment.name ? { name: payment.name } : {}),
    amount: payment.amount,
    currency: payment.currency || "USD",
    products: payment.products,
    tracking,
    platform: "Whop",
    emailScope: "whop-delivery",
    logTag: "whop",
  });
}
