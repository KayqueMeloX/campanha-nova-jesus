import { sendMetaConversionEvent } from "@/lib/meta-capi";
import { deliveryFilesFor, deliveryLinksFor, productLabel } from "@/lib/mundpay-delivery";
import { metaEventForProducts } from "@/lib/mundpay";
import {
  gatingSecret,
  memberToken,
  readGatingEnv,
  signedDownloadPath,
} from "@/lib/delivery-gating";
import {
  buildUtmifyOrder,
  extractUtms,
  fetchWhopUtms,
  hasAdAttribution,
  sendUtmifyOrder,
} from "@/lib/utmify-order";
import { resolveAdTracking } from "@/lib/meta-ad-lookup";
import { isDeliverableEmail } from "@/lib/mundpay-webhook-security";
import { trackingLookupKeys, type CheckoutSignals } from "@/lib/meta-signals";
import { SITE_URL } from "@/lib/site";
import {
  brevoGatewayConfigured,
  brevoIdempotencyKey,
  sendBrevoGatewayEmail,
} from "@/lib/brevo.server";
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
const esc = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (char) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
  );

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
  const needsSaved = !tracking["fbp"] && !tracking["fbc"];
  let saved: CheckoutSignals | null = null;
  if (needsSaved) {
    try {
      const { findCheckoutSignals } = await import("@/lib/meta-signals.server");
      saved = await findCheckoutSignals(trackingLookupKeys(tracking));
    } catch {
      saved = null;
    }
  }
  const fbp = saved?.fbp ?? tracking["fbp"];
  const fbc = saved?.fbc ?? tracking["fbc"];
  const canEmail = Boolean(payment.email && isDeliverableEmail(payment.email));
  const name = payment.name || "Blessed Friend";
  await sendMetaConversionEvent({
    eventName: metaEventForProducts(payment.products),
    ...(payment.id ? { eventId: payment.id } : {}),
    eventSourceUrl: `${SITE_URL}/faith-app`,
    userData: {
      ...(payment.email ? { email: payment.email, externalId: payment.email } : {}),
      ...(payment.name ? { name: payment.name } : {}),
      ...(saved?.clientIpAddress ? { clientIpAddress: saved.clientIpAddress } : {}),
      ...(saved?.clientUserAgent ? { clientUserAgent: saved.clientUserAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
    },
    customData: { value: payment.amount, currency: payment.currency || "USD" },
  });

  const utmifyToken = process.env["UTMIFY_API_TOKEN"] || process.env["UTMIFYAPIBMGRINGA"];
  if (utmifyToken && payment.email) {
    try {
      const kit = payment.products.find((product) => product.kind === "tier");
      const trackingForAds = await resolveAdTracking(tracking);
      const order = buildUtmifyOrder({
        orderId: payment.id || `whop-${payment.email}`,
        email: payment.email,
        name,
        amount: payment.amount,
        prayerCount: kit?.kind === "tier" ? kit.count : 0,
        productName: payment.products.map(productLabel).join(" + ") || "Seed of Faith",
        platform: "Whop",
        approvedAt: new Date(),
        tracking: trackingForAds,
      });
      const result = await sendUtmifyOrder(utmifyToken, order);
      if (!result.ok) console.error(`[whop] UTMify failed [${result.status}]`);
    } catch (error) {
      console.error("[whop] UTMify error", error instanceof Error ? error.message : error);
    }
  }

  if (!brevoGatewayConfigured() || !canEmail || !payment.email) return;
  const items = deliveryFilesFor(payment.products);
  // The subject names what was bought; free bonuses appear as download buttons only.
  const title = payment.products.map(productLabel).join(" + ");
  const secret = gatingSecret(readGatingEnv());
  const files = await Promise.all(
    items.map(async (item) => ({
      ...item,
      url: secret
        ? `${SITE_URL}${await signedDownloadPath(item.pdf, secret)}`
        : `${SITE_URL}/media/ebooks/${item.pdf}`,
    })),
  );
  const appUrl = secret
    ? `${SITE_URL}/faith-app?mt=${await memberToken(secret)}&delivery=1`
    : `${SITE_URL}/faith-app?paid=true&delivery=1`;
  if (secret && payment.id) {
    try {
      const { recordDeliveryOrder } = await import("@/lib/delivery-access.server");
      await recordDeliveryOrder(payment.id, items);
    } catch (error) {
      console.error(
        "[whop] delivery order not saved",
        error instanceof Error ? error.message : "Unknown failure",
      );
    }
  }
  const buttons = files
    .map(
      (item) =>
        `<p><a href="${item.url}" style="background:#e0a91d;color:#120e04;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Download: ${esc(item.title)}</a></p>`,
    )
    .join("");
  const pages = deliveryLinksFor(payment.products, name)
    .map(
      (link) =>
        `<p><a href="${SITE_URL}${link.path}" style="background:#2b200b;color:#f5d67a;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Open: ${esc(link.title)}</a></p>`,
    )
    .join("");
  const res = await sendBrevoGatewayEmail({
    sender: { name: "My Faith Sanctuary", email: "support.fakko.solutions@gmail.com" },
    to: [{ email: payment.email, name }],
    subject: `[Access Granted] ${title} — My Faith Sanctuary`,
    htmlContent: `<div style="font-family:Georgia,serif;max-width:580px;margin:auto;padding:28px;background:#fffaf0;color:#2b200b"><h2 style="color:#b88812">Welcome, ${esc(name)}</h2><p>Your purchase of <b>${esc(title)}</b> is confirmed.</p>${buttons}${pages}<p><a href="${appUrl}" style="color:#8a6a1b;font-weight:bold">Open your Members App &rarr;</a></p><p style="font-size:13px;color:#666">No login needed — your progress is saved on your phone.</p></div>`,
    attachment: files.map((item) => ({ url: item.url, name: item.pdf })),
    headers: payment.id
      ? { idempotencyKey: await brevoIdempotencyKey("whop-delivery", payment.id) }
      : undefined,
  });
  if (!res.ok) console.error(`[whop] Brevo failed [${res.status}]`);
}
