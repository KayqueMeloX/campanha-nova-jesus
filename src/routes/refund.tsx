import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal/LegalPage";

const TITLE = "Refund Policy — 60-Day Money-Back Guarantee";
const DESC =
  "Every product is covered by a 60-day money-back guarantee. Email support to request a refund.";

export const Route = createFileRoute("/refund")({
  component: RefundPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function RefundPage() {
  return (
    <LegalPage title="Refund Policy" refundHref="/refund" kitsHref="/ds">
      <p className="text-base text-foreground">60-day money-back guarantee</p>
      <p>
        Every product sold on the kit page is covered by a 60-day money-back guarantee, counted from
        the date of purchase. If a product is not right for you, you can request a full refund
        within those 60 days.
      </p>
      <p>
        Payments are processed securely by the checkout provider, which issues the refund to the
        original payment method.
      </p>
      <p>
        To request a refund, email{" "}
        <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
          support.fakko.solutions@gmail.com
        </a>
        . We reply within 24 hours.
      </p>
      <p>
        <a href="/ds" className="underline">
          Back to the kits
        </a>
      </p>
    </LegalPage>
  );
}
