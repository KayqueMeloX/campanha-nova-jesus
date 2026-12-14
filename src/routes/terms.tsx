import { createFileRoute } from "@tanstack/react-router";

import { TermsContent } from "@/components/white-sales/legal";
import { WhiteFrame } from "@/components/white-sales/WhiteFrame";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Terms" },
      {
        name: "description",
        content:
          "Terms for digital prayer kits. One-time prices in USD. 60-day money-back guarantee. Payments are processed securely by the checkout provider.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function TermsPage() {
  return (
    <WhiteFrame>
      <TermsContent />
    </WhiteFrame>
  );
}
