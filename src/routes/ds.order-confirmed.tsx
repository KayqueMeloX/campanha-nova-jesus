import { createFileRoute } from "@tanstack/react-router";

import { DsQuietFooter } from "@/components/ds/DsQuietFooter";
import { DS24_THANKYOU_BADGE } from "@/components/ds/DigistoreScript";

export const Route = createFileRoute("/ds/order-confirmed")({
  component: DsOrderConfirmed,
  head: () => ({
    meta: [
      { title: "Order Confirmed — Thank You" },
      {
        name: "description",
        content:
          "Your order is confirmed. Your download link is in your Digistore24 order confirmation email.",
      },
      { property: "og:title", content: "Order Confirmed — Thank You" },
      {
        property: "og:description",
        content:
          "Your order is confirmed. Your download link is in your Digistore24 order confirmation email.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

/** Digistore24 thank-you page: access steps, billing note, guarantee and support. No downloads, no tracking. */
function DsOrderConfirmed() {
  return (
    <div
      className="theme-sanctuary min-h-screen bg-background text-foreground"
      data-testid="thank-you-page"
    >
      <main className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-center text-3xl font-bold text-primary">
          Thank you — your order is confirmed
        </h1>

        <section className="mt-8 space-y-4 rounded-2xl border border-primary bg-card p-6">
          <h2 className="text-xl font-bold">How to access your product</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            <li>
              Digistore24 has sent your order confirmation to the email you used at checkout. It
              contains your personal download link (check your spam folder).
            </li>
            <li>
              You can also download your product from the Digistore24 receipt page shown right after
              payment.
            </li>
            <li>
              If you can&apos;t find your email, contact support and we&apos;ll resend your access.
            </li>
          </ol>
        </section>

        <section className="mt-6 space-y-2 text-sm text-muted-foreground">
          <p>
            Your product is a digital download delivered by email and on the Digistore24 receipt
            page.
          </p>
          <p>
            <strong className="text-foreground">Billing:</strong> Your order is processed and billed
            by Digistore24. The charge on your statement will appear as Digistore24.
          </p>
          <p>
            <strong className="text-foreground">60-day money-back guarantee:</strong> request a full
            refund within 60 days of purchase. See our{" "}
            <a href="/ds/refund" className="underline">
              Refund Policy
            </a>
            .
          </p>
          <p>
            <strong className="text-foreground">Support:</strong> Email{" "}
            <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
              support.fakko.solutions@gmail.com
            </a>{" "}
            or use our{" "}
            <a href="/support" className="underline">
              support page
            </a>
            . We reply within 24 hours. Digistore24 support:{" "}
            <a
              href="https://www.digistore24.com/support"
              className="underline"
              rel="noopener noreferrer"
            >
              https://www.digistore24.com/support
            </a>
            .
          </p>
          <p>
            <a href="/imprint" className="underline">
              Imprint
            </a>{" "}
            ·{" "}
            <a href="/terms" className="underline">
              Terms
            </a>{" "}
            ·{" "}
            <a href="/privacy" className="underline">
              Privacy
            </a>
          </p>
        </section>
      </main>
      <DsQuietFooter src={DS24_THANKYOU_BADGE} tone="light" />
    </div>
  );
}
