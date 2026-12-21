import { createFileRoute } from "@tanstack/react-router";
import { sendMetaConversionEvent } from "@/lib/meta-capi";
import { deliveryFilesFor, deliveryLinksFor, productLabel } from "@/lib/mundpay-delivery";
import { isPaidStatus, metaEventForProducts, parseMundpaySale, productsForPaidSale } from "@/lib/mundpay";
import { gatingSecret, memberToken, readGatingEnv, signedDownloadPath } from "@/lib/delivery-gating";
import { buildUtmifyOrder, sendUtmifyOrder } from "@/lib/utmify-order";
import { resolveAdTracking } from "@/lib/meta-ad-lookup";
import { authorizeMundpayWebhook, describeZodIssues, isDeliverableEmail, mundpayWebhookSchema, payloadHasOrderIdentity } from "@/lib/mundpay-webhook-security";
import { closesRecovery, recoveryReason } from "@/lib/mundpay-recovery";
import { trackingLookupKeys, type CheckoutSignals } from "@/lib/meta-signals";
import { hasPendingUtms, mergeTracking } from "@/lib/mundpay-pending-tracking";
import { SITE_URL } from "@/lib/site";
import {
  brevoGatewayConfigured,
  brevoIdempotencyKey,
  sendBrevoGatewayEmail,
} from "@/lib/brevo.server";

const OK = () => new Response("OK", { status: 200 });
const esc = (s: string) => s.replace(/[<>&"']/g, "");

export const Route = createFileRoute("/api/public/mundpay-webhook")({
  server: {
    handlers: {
      GET: async () => OK(),
      POST: async ({ request }) => {
        const denied = await authorizeMundpayWebhook(request, process.env["MUNDPAY_WEBHOOK_SECRET"]);
        if (denied) return denied;
        let body: unknown;
        try { body = await request.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
        const validated = mundpayWebhookSchema.safeParse(body);
        if (!validated.success) {
          // Paths and messages only, including every union branch. Never the field values.
          console.error("[mundpay] invalid payload", JSON.stringify(describeZodIssues(validated.error)));
          if (!payloadHasOrderIdentity(body)) return new Response("Invalid sale payload", { status: 400 });
        }
        const sale = parseMundpaySale(validated.success ? validated.data : body);

        // A click in one browser and a payment in another arrive as two orders. Keep the click.
        if (!isPaidStatus(sale.status) && sale.email && hasPendingUtms(sale.tracking)) {
          try {
            const { savePendingTracking } = await import("@/lib/mundpay-pending-tracking.server");
            await savePendingTracking(sale.email, sale.orderId, sale.tracking);
          } catch (error) {
            console.error("[mundpay] pending tracking not saved", error instanceof Error ? error.message : "Unknown failure");
          }
        }

        // Recovery is an email-producing public action: unlike legacy paid delivery,
        // it must never operate without a verified shared secret.
        const verified = Boolean(process.env["MUNDPAY_WEBHOOK_SECRET"]);
        if (verified && (isPaidStatus(sale.status) || closesRecovery(sale.status) || recoveryReason(sale.status))) {
          try {
            const { closeMundpayRecovery, sendMundpayRecovery } = await import("@/lib/mundpay-recovery.server");
            if (isPaidStatus(sale.status) || closesRecovery(sale.status)) {
              await closeMundpayRecovery(sale.orderId);
            } else {
              await sendMundpayRecovery(sale);
              return OK();
            }
          } catch (error) {
            console.error("[mundpay] recovery error", error instanceof Error ? error.message : "Unknown failure");
            // Preserve the paid conversion and delivery even when recovery state fails.
            if (!isPaidStatus(sale.status)) return new Response("Recovery unavailable", { status: 503 });
          }
        } else if (recoveryReason(sale.status)) {
          return new Response("Recovery requires webhook authentication", { status: 503 });
        }

        if (!isPaidStatus(sale.status)) return OK();
        const canEmail = isDeliverableEmail(sale.email);
        if (!canEmail) console.error("[mundpay] delivery email skipped; customer email failed validation");
        // The paid browser may have no ad click. The pending order for this email still does.
        let tracking = sale.tracking;
        if (!hasPendingUtms(tracking)) {
          try {
            const { loadPendingTracking } = await import("@/lib/mundpay-pending-tracking.server");
            const stored = await loadPendingTracking(sale.email);
            if (stored) {
              tracking = mergeTracking(tracking, stored);
              console.log("[mundpay] tracking restored from pending order");
            }
          } catch (error) {
            console.error("[mundpay] pending tracking lookup failed", error instanceof Error ? error.message : "Unknown failure");
          }
        }
        // A paid order is never dropped: unrecognised products still reach Meta and UTMify.
        const products = productsForPaidSale(sale);
        if (products.length === 0) console.error("[mundpay] paid order with no recognised product", sale.orderId);

        // One Purchase per front sale: the order id is the event id the browser tracker uses, so Meta merges both.
        // Orders without a front kit (upsells, a bump alone) are reported as UpsellPurchase instead.
        const signals = sale.client ?? {};
        // Signals the browser saved when this buyer opened the checkout fill whatever Mundpay did not return.
        let saved: CheckoutSignals | null = null;
        const needsSaved = !signals.ip || !signals.userAgent || !signals.fbp || !signals.fbc;
        if (needsSaved) {
          try {
            const { findCheckoutSignals } = await import("@/lib/meta-signals.server");
            saved = await findCheckoutSignals(trackingLookupKeys(tracking));
          } catch { saved = null; }
        }
        // Key names and a yes/no only: no tracking or signal value is ever logged.
        console.log("[mundpay] meta signals", JSON.stringify({ trackingKeys: Object.keys(tracking).sort(), matched: Boolean(saved) }));
        const clientIp = signals.ip ?? saved?.clientIpAddress;
        const userAgent = signals.userAgent ?? saved?.clientUserAgent;
        const fbp = signals.fbp ?? saved?.fbp ?? tracking["fbp"];
        const fbc = signals.fbc ?? saved?.fbc ?? tracking["fbc"];
        await sendMetaConversionEvent({
          eventName: metaEventForProducts(products, sale.offers), eventId: sale.orderId, eventSourceUrl: `${SITE_URL}/faith-app`,
          userData: {
            email: sale.email, externalId: sale.email,
            ...(sale.phone ? { phone: sale.phone } : {}),
            ...(sale.name ? { name: sale.name } : {}),
            ...(clientIp ? { clientIpAddress: clientIp } : {}),
            ...(userAgent ? { clientUserAgent: userAgent } : {}),
            ...(fbp ? { fbp } : {}),
            ...(fbc ? { fbc } : {}),
            ...(signals.country ? { country: signals.country } : {}),
          },
          customData: { value: sale.amount, currency: sale.currency },
        });

        // Backup delivery to UTMify: same orderId as Mundpay's native integration, so UTMify merges rather than duplicates.
        // Support the owner's existing BM credential without copying or exposing its value.
        const utmifyToken = process.env["UTMIFY_API_TOKEN"] || process.env["UTMIFYAPIBMGRINGA"];
        if (utmifyToken) {
          try {
            // The kit, wherever Mundpay lists it: an order bump can come first in the offers.
            const kit = products.find((p) => p.kind === "tier");
            // A sale that arrives with only the ad name gets its Meta ad id back, so UTMify can attribute it.
            const trackingForAds = await resolveAdTracking(tracking);
            const order = buildUtmifyOrder({
              orderId: sale.orderId, email: sale.email, name: sale.name, amount: sale.amount,
              prayerCount: kit?.kind === "tier" ? kit.count : 0,
              productName: products.length
                ? products.map(productLabel).join(" + ")
                : sale.offers.find((offer) => offer.name)?.name || "Paid order",
              platform: "Mundpay", approvedAt: new Date(), tracking: trackingForAds,
            });
            const r = await sendUtmifyOrder(utmifyToken, order);
            if (!r.ok) console.error(`[mundpay] UTMify failed [${r.status}]`);
            else console.log("[mundpay] UTMify order accepted", sale.orderId);
          } catch (e) { console.error("[mundpay] UTMify error", e instanceof Error ? e.message : e); }
        } else console.error("[mundpay] UTMify backup skipped; token is not configured");

        if (!brevoGatewayConfigured() || products.length === 0 || !canEmail) return OK();
        const items = deliveryFilesFor(products);
        // The subject names what was bought; free bonuses appear as download buttons only.
        const title = products.map(productLabel).join(" + ");
        // Gating off: the public files, as always. Gating on: 7-day signed links and a members token for this order.
        const secret = gatingSecret(readGatingEnv());
        const files = await Promise.all(items.map(async (i) => ({ ...i, url: secret ? `${SITE_URL}${await signedDownloadPath(i.pdf, secret)}` : `${SITE_URL}/media/ebooks/${i.pdf}` })));
        const appUrl = secret ? `${SITE_URL}/faith-app?mt=${await memberToken(secret)}&delivery=1` : `${SITE_URL}/faith-app?paid=true&delivery=1`;
        // One [Access Granted] email per Mundpay order id, even when order.paid is posted twice.
        let claimed = true;
        try {
          const { claimPaidDelivery } = await import("@/lib/delivery-access.server");
          claimed = await claimPaidDelivery(sale.orderId, items);
        } catch (error) {
          console.error("[mundpay] delivery claim unavailable", error instanceof Error ? error.message : "Unknown failure");
        }
        if (!claimed) {
          console.log("[mundpay] delivery email already sent", sale.orderId);
          return OK();
        }
        if (secret) {
          try {
            const { recordDeliveryOrder } = await import("@/lib/delivery-access.server");
            await recordDeliveryOrder(sale.orderId, items);
          } catch (error) { console.error("[mundpay] delivery order not saved", error instanceof Error ? error.message : "Unknown failure"); }
        }
        const buttons = files.map((i) => `<p><a href="${i.url}" style="background:#e0a91d;color:#120e04;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Download: ${esc(i.title)}</a></p>`).join("");
        // Pages rather than files: the Script carries the buyer's first name, the audios play on the site.
        const pages = deliveryLinksFor(products, sale.name).map((l) => `<p><a href="${SITE_URL}${l.path}" style="background:#2b200b;color:#f5d67a;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">Open: ${esc(l.title)}</a></p>`).join("");
        const res = await sendBrevoGatewayEmail({
          sender: { name: "My Faith Sanctuary", email: "support.fakko.solutions@gmail.com" },
          to: [{ email: sale.email, name: sale.name }],
          subject: `[Access Granted] ${title} — My Faith Sanctuary`,
          htmlContent: `<div style="font-family:Georgia,serif;max-width:580px;margin:auto;padding:28px;background:#fffaf0;color:#2b200b"><h2 style="color:#b88812">Welcome, ${esc(sale.name)}</h2><p>Your purchase of <b>${esc(title)}</b> is confirmed.</p>${buttons}${pages}<p><a href="${appUrl}" style="color:#8a6a1b;font-weight:bold">Open your Members App &rarr;</a></p><p style="font-size:13px;color:#666">No login needed — your progress is saved on your phone.</p></div>`,
          attachment: files.map((i) => ({ url: i.url, name: i.pdf })),
          headers: {
            idempotencyKey: await brevoIdempotencyKey("mundpay-delivery", sale.orderId),
          },
        });
        if (!res.ok) {
          console.error(`[mundpay] Brevo failed [${res.status}]`);
          // Keep the row when gating needs it for the confirmation page; otherwise free the claim for a retry.
          if (!secret) {
            try {
              const { releasePaidDelivery } = await import("@/lib/delivery-access.server");
              await releasePaidDelivery(sale.orderId);
            } catch (error) { console.error("[mundpay] delivery claim not released", error instanceof Error ? error.message : "Unknown failure"); }
          }
        }
        return OK();
      },
    },
  },
});
