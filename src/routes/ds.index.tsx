import { createFileRoute } from "@tanstack/react-router";

import { WhiteSalesPage } from "@/components/white-sales/WhiteSalesPage";

const TITLE = "Seed of Faith — Digital Prayer Guides";
const DESC =
  "Four digital prayer kits in PDF, from $27 to $100, one payment each. The download link is emailed after purchase. 60-day money-back guarantee. Payments are processed securely by the checkout provider.";

export const Route = createFileRoute("/ds/")({
  component: WhiteSalesPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
