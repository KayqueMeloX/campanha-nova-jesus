import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/ds/refund")({
  component: DsRefund,
  head: () => ({
    meta: [
      { title: "Refund Policy — 60-Day Money-Back Guarantee" },
      {
        name: "description",
        content:
          "Every product is covered by a 60-day money-back guarantee. Refunds are issued by our reseller Digistore24.",
      },
      { property: "og:title", content: "Refund Policy — 60-Day Money-Back Guarantee" },
      {
        property: "og:description",
        content:
          "Every product is covered by a 60-day money-back guarantee. Refunds are issued by our reseller Digistore24.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function DsRefund() {
  return (
    <div
      className="theme-sanctuary min-h-screen bg-background text-foreground"
      data-testid="refund-page"
    >
      <main className="mx-auto max-w-2xl px-5 py-12">
        <h1 className="font-serif text-3xl font-semibold">Refund Policy</h1>
        <p className="mt-2 text-lg text-muted-foreground">60-day money-back guarantee</p>

        <section className="mt-8 space-y-3 text-sm leading-relaxed">
          <h2 className="font-serif text-xl font-semibold">Our guarantee</h2>
          <p>
            Every product we sell is covered by a 60-day money-back guarantee, counted from the date
            of purchase. If a product is not right for you, you can request a full refund within
            those 60 days.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-sm leading-relaxed">
          <h2 className="font-serif text-xl font-semibold">Who issues the refund</h2>
          <p>
            Purchases are processed by our reseller Digistore24, so refunds are issued by
            Digistore24 to the original payment method.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-sm leading-relaxed">
          <h2 className="font-serif text-xl font-semibold">How to request a refund</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Use the link in your Digistore24 order confirmation email, or</li>
            <li>
              Contact Digistore24 support at{" "}
              <a
                href="https://www.digistore24.com/support"
                className="underline"
                rel="noopener noreferrer"
              >
                https://www.digistore24.com/support
              </a>
              , or
            </li>
            <li>
              Email us at{" "}
              <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
                support.fakko.solutions@gmail.com
              </a>{" "}
              or write through our{" "}
              <a href="/support" className="underline">
                support page
              </a>
              . We reply within 24 hours.
            </li>
          </ul>
        </section>

        <nav
          className="mt-10 flex flex-wrap gap-4 border-t border-border pt-6 text-sm text-muted-foreground"
          aria-label="Legal"
        >
          <a href="/" className="hover:text-foreground">
            ← Back to the quiz
          </a>
          <a href="/offer" className="hover:text-foreground">
            Offer
          </a>
          <a href="/terms" className="hover:text-foreground">
            Terms
          </a>
          <a href="/privacy" className="hover:text-foreground">
            Privacy
          </a>
          <a href="/imprint" className="hover:text-foreground">
            Imprint
          </a>
        </nav>
      </main>
    </div>
  );
}
