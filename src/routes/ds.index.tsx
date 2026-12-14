import { createFileRoute } from "@tanstack/react-router";

import { KitSalesPage } from "@/components/sales/KitSalesPage";

const TITLE = "Seed of Faith — Digital Prayer Guides";
const DESC =
  "Four digital prayer kits in PDF, from $27 to $100, one payment each. Delivered by email after purchase. 60-day money-back guarantee. Payments are processed securely by the checkout provider.";

export const Route = createFileRoute("/ds/")({
  component: DsSalesPage,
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

function DsSalesPage() {
  return <KitSalesPage />;
}
