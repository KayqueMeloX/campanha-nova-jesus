import { sendMetaConversionEvent } from "@/lib/meta-capi";
import { deliveryFilesFor, deliveryLinksFor, productLabel } from "@/lib/mundpay-delivery";
import { metaEventForProducts, type MundpayProduct } from "@/lib/mundpay";
import {
  gatingSecret,
  memberToken,
  readGatingEnv,
  signedDownloadPath,
} from "@/lib/delivery-gating";
import { buildUtmifyOrder, sendUtmifyOrder } from "@/lib/utmify-order";
import { resolveAdTracking } from "@/lib/meta-ad-lookup";
import { isDeliverableEmail } from "@/lib/mundpay-webhook-security";
import { trackingLookupKeys, type CheckoutSignals } from "@/lib/meta-signals";
import { SITE_URL } from "@/lib/site";
import {
  brevoGatewayConfigured,
  brevoIdempotencyKey,
  sendBrevoGatewayEmail,
} from "@/lib/brevo.server";

const esc = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (char) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
  );

export interface PaidDeliveryInput {
  orderId?: string | undefined;
  email?: string | undefined;
  name?: string | undefined;
  amount: number;
  currency: string;
  products: MundpayProduct[];
  tracking: Record<string, string>;
  platform: string;
  emailScope: "whop-delivery" | "kashpay-delivery" | "vendepay-delivery";
  logTag: string;
}

/** Shared paid-order delivery: Meta CAPI, UTMify, order record and the Brevo access email. */
export async function deliverPaidOrder(input: PaidDeliveryInput): Promise<void> {
  const tracking = input.tracking;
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
  const canEmail = Boolean(input.email && isDeliverableEmail(input.email));
  const name = input.name || "Blessed Friend";
  await sendMetaConversionEvent({
    eventName: metaEventForProducts(input.products),
    ...(input.orderId ? { eventId: input.orderId } : {}),
    eventSourceUrl: `${SITE_URL}/faith-app`,
    userData: {
      ...(input.email ? { email: input.email, externalId: input.email } : {}),
      ...(input.name ? { name: input.name } : {}),
      ...(saved?.clientIpAddress ? { clientIpAddress: saved.clientIpAddress } : {}),
      ...(saved?.clientUserAgent ? { clientUserAgent: saved.clientUserAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
    },
    customData: { value: input.amount, currency: input.currency || "USD" },
  });

  const utmifyToken = process.env["UTMIFY_API_TOKEN"] || process.env["UTMIFYAPIBMGRINGA"];
  if (utmifyToken && input.email) {
    try {
      const kit = input.products.find((product) => product.kind === "tier");
      const trackingForAds = await resolveAdTracking(tracking);
      const order = buildUtmifyOrder({
        orderId: input.orderId || `${input.platform.toLowerCase()}-${input.email}`,
        email: input.email,
        name,
        amount: input.amount,
        prayerCount: kit?.kind === "tier" ? kit.count : 0,
        productName: input.products.map(productLabel).join(" + ") || "Seed of Faith",
        platform: input.platform,
        approvedAt: new Date(),
        tracking: trackingForAds,
      });
      const result = await sendUtmifyOrder(utmifyToken, order);
      if (!result.ok) console.error(`[${input.logTag}] UTMify failed [${result.status}]`);
    } catch (error) {
      console.error(
        `[${input.logTag}] UTMify error`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  if (!brevoGatewayConfigured() || !canEmail || !input.email) return;
  const items = deliveryFilesFor(input.products);
  const title = input.products.map(productLabel).join(" + ");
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
  if (secret && input.orderId) {
    try {
      const { recordDeliveryOrder } = await import("@/lib/delivery-access.server");
      await recordDeliveryOrder(input.orderId, items);
    } catch (error) {
      console.error(
        `[${input.logTag}] delivery order not saved`,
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
  const pages = deliveryLinksFor(input.products, name)
    .map(
      (link) =>
        `<p><a href="${SITE_URL}${link.path}" style="background:#2b200b;color:#f5d67a;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Open: ${esc(link.title)}</a></p>`,
    )
    .join("");
  const res = await sendBrevoGatewayEmail({
    sender: { name: "My Faith Sanctuary", email: "support.fakko.solutions@gmail.com" },
    to: [{ email: input.email, name }],
    subject: `[Access Granted] ${title} — My Faith Sanctuary`,
    htmlContent: `<div style="font-family:Georgia,serif;max-width:580px;margin:auto;padding:28px;background:#fffaf0;color:#2b200b"><h2 style="color:#b88812">Welcome, ${esc(name)}</h2><p>Your purchase of <b>${esc(title)}</b> is confirmed.</p>${buttons}${pages}<p><a href="${appUrl}" style="color:#8a6a1b;font-weight:bold">Open your Members App &rarr;</a></p><p style="font-size:13px;color:#666">No login needed — your progress is saved on your phone.</p></div>`,
    attachment: files.map((item) => ({ url: item.url, name: item.pdf })),
    headers: input.orderId
      ? { idempotencyKey: await brevoIdempotencyKey(input.emailScope, input.orderId) }
      : undefined,
  });
  if (!res.ok) console.error(`[${input.logTag}] Brevo failed [${res.status}]`);
}
