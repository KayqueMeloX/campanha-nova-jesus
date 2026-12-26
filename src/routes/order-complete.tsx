import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { gatewayCopy } from "@/lib/checkout-links";
import { KASHPAY_CHARGED_COPY } from "@/lib/kashpay-links";
import { prefersKashPayUpsell } from "@/lib/kashpay-session";
import { VENDEPAY_CHARGED_COPY } from "@/lib/vendepay-links";
import { prefersVendePayUpsell } from "@/lib/vendepay-session";
import { deliveryFor } from "@/lib/order-delivery";
import { getDeliveryAccess } from "@/lib/delivery.functions";

const text = z.union([z.string(), z.number()]).optional().transform((v) => (v == null ? undefined : String(v)));

export const Route = createFileRoute("/order-complete")({
  validateSearch: z.object({
    item: text,
    // Any of these may carry the Mundpay order id; it is what unlocks signed links when delivery is gated.
    order_id: text, orderId: text, transaction_id: text, sale_id: text, session_id: text, tx: text, id: text,
  }),
  loaderDeps: ({ search }) => {
    const orderId = search.order_id ?? search.orderId ?? search.transaction_id ?? search.sale_id ?? search.session_id ?? search.tx ?? search.id;
    return orderId ? { orderId } : {};
  },
  loader: ({ deps }) => getDeliveryAccess({ data: deps }),
  errorComponent: () => (
    <p className="p-8 text-center text-sm">This page could not load. Your guide was sent to the email used at checkout. <a href="/support" className="underline">Contact support</a>.</p>
  ),
  notFoundComponent: () => <p className="p-8 text-center text-sm">Order page not found. <a href="/support" className="underline">Contact support</a>.</p>,
  component: OrderComplete,
  head: () => ({
    meta: [
      { title: "Order Confirmed — Access Your Faith Guide" },
      { name: "description", content: "Your order is confirmed. Download your devotional guide instantly — no password or login required." },
      { property: "og:title", content: "Order Confirmed — Access Your Faith Guide" },
      { property: "og:description", content: "Instant download of your devotional guide, no login required." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

/** Public thank-you page meeting the payment provider criteria: no login, clear access, billing note, guarantee, support. */
function OrderComplete() {
  const { item } = Route.useSearch();
  const d = deliveryFor(item);
  const access = Route.useLoaderData();
  const pdfUrl = `/media/ebooks/${d.pdf}`;
  const appUrl = access.gating ? access.appUrl ?? "/support" : "/faith-app?paid=true&delivery=1";
  const [chargedBy, setChargedBy] = useState(gatewayCopy().chargedBy);
  useEffect(() => {
    if (prefersVendePayUpsell(window.location.search)) setChargedBy(VENDEPAY_CHARGED_COPY);
    else if (prefersKashPayUpsell(window.location.search)) setChargedBy(KASHPAY_CHARGED_COPY);
  }, []);
  return (
    <div className="theme-sanctuary min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-center text-3xl font-bold text-primary">Thank you — your order is confirmed</h1>
        <p className="mt-3 text-center text-muted-foreground">Product: <strong className="text-foreground">{d.title}</strong></p>

        <section className="mt-8 space-y-4 rounded-2xl border border-primary bg-card p-6">
          <h2 className="text-xl font-bold">How to access your product</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>Click the button below to download your PDF guide right now. No password or login is required.</li>
            <li>A copy of the download link was also sent to the email you used at checkout (check your spam folder).</li>
            <li>Optionally, open the free web devotional app on your phone — no account needed.</li>
          </ol>
          {access.gating ? (
            access.files.length > 0 ? access.files.map((f) => (
              <a key={f.url} href={f.url} className="block rounded-xl border border-primary bg-primary/10 px-5 py-3 text-center font-semibold text-primary">
                Download: {f.title}
              </a>
            )) : (
              <p className="rounded-xl border border-border p-4 text-sm">Your download links were sent to the email used at checkout. If they have not arrived, <a href="/support" className="underline">contact support</a>.</p>
            )
          ) : (
            <>
              <a href={pdfUrl} download className="block rounded-xl bg-primary px-5 py-4 text-center font-bold text-primary-foreground">
                Download my PDF guide
              </a>
              {d.guides?.map((g) => (
                <a key={g.pdf} href={`/media/ebooks/${g.pdf}`} download className="block rounded-xl border border-primary bg-primary/10 px-5 py-3 text-center font-semibold text-primary">
                  Download: {g.title}
                </a>
              ))}
              {d.links?.map((l) => (
                <a key={l.path} href={l.path} className="block rounded-xl border border-primary bg-primary/10 px-5 py-3 text-center font-semibold text-primary">
                  Open: {l.title}
                </a>
              ))}
              {d.bonuses?.map((b) => (
                <a key={b.pdf} href={`/media/ebooks/${b.pdf}`} download className="block rounded-xl border border-primary bg-primary/10 px-5 py-3 text-center font-semibold text-primary">
                  Download my free bonus: {b.title}
                </a>
              ))}
            </>
          )}
          <a href={appUrl} className="block rounded-xl border border-primary px-5 py-3 text-center font-semibold text-primary">
            Open the web devotional app
          </a>
        </section>

        <section className="mt-6 space-y-2 text-sm text-muted-foreground">
          <p><strong className="text-foreground">Billing:</strong> {chargedBy}</p>
          <p><strong className="text-foreground">30-day money-back guarantee:</strong> If you are not satisfied, request a full refund within 30 days of purchase. See our <a href="/refund" className="underline">Refund Policy</a>.</p>
          <p><strong className="text-foreground">Support:</strong> Email <a href="mailto:support.fakko.solutions@gmail.com" className="underline">support.fakko.solutions@gmail.com</a> or use our <a href="/support" className="underline">support page</a>. We reply within 24 hours.</p>
          <p><a href="/terms" className="underline">Terms</a> · <a href="/privacy" className="underline">Privacy</a></p>
        </section>
      </main>
    </div>
  );
}
