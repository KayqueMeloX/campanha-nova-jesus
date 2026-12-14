import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Terms" },
      {
        name: "description",
        content:
          "Terms for digital prayer kits. Payments are processed securely by the checkout provider. 60-day money-back guarantee.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function TermsPage() {
  return (
    <LegalPage title="Terms" refundHref="/refund" kitsHref="/ds">
      <p>
        These pages sell digital prayer kits and related digital guides. Payments are processed
        securely by the checkout provider. Prices shown are one-time payments in USD. There is no
        subscription.
      </p>
      <p>
        After checkout, the download link is emailed to the address you entered and shown on the
        checkout receipt. Nothing is shipped.
      </p>
      <p>
        The files are written prayers and readings for personal use. They are not financial,
        medical, legal, or psychological advice, and they are not a promise of income, health, or
        any other result.
      </p>
      <p>The files are for your personal use. Please do not resell or redistribute them.</p>
      <p>
        Every purchase is covered by a 60-day money-back guarantee. See the{" "}
        <a href="/refund" className="underline">
          refund policy
        </a>
        .
      </p>
      <p>
        Contact:{" "}
        <a href="mailto:support.fakko.solutions@gmail.com" className="underline">
          support.fakko.solutions@gmail.com
        </a>
      </p>
    </LegalPage>
  );
}
