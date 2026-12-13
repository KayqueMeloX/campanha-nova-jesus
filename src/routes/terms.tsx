import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/legal/LegalPage";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Terms" },
      { name: "description", content: "Terms for digital prayer kits sold through Digistore24." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function TermsPage() {
  return (
    <LegalPage title="Terms">
      <p>
        These pages sell digital prayer kits and related digital guides. Payment is processed by our
        reseller Digistore24, which is the merchant of record. Prices shown are one-time payments in
        USD. There is no subscription.
      </p>
      <p>
        After checkout you receive instant digital access by download link in your Digistore24 order
        confirmation email and on the Digistore24 receipt page. Nothing is shipped.
      </p>
      <p>
        Every purchase is covered by a 60-day money-back guarantee. See the{" "}
        <a href="/ds/refund" className="underline">
          refund policy
        </a>
        .
      </p>
    </LegalPage>
  );
}
