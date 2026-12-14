import { createFileRoute } from "@tanstack/react-router";

import { RefundContent } from "@/components/white-sales/legal";
import { WhiteFrame } from "@/components/white-sales/WhiteFrame";

const TITLE = "Refund policy — 60-day money-back guarantee";
const DESC =
  "Every product can be refunded within 60 days of purchase. Email support.fakko.solutions@gmail.com. Payments are processed securely by the checkout provider.";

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
    <WhiteFrame>
      <RefundContent />
    </WhiteFrame>
  );
}
