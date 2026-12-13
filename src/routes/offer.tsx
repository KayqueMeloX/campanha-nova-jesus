import { createFileRoute } from "@tanstack/react-router";

import { OfferPage } from "@/components/offer/OfferPage";

const TITLE = "Time to Thrive — Choose Your Seed of Faith";
const DESC =
  "A digital prayer kit with 60, 120, 180 or 240 sacred prayers. Instant digital access and a 60-day money-back guarantee.";

export const Route = createFileRoute("/offer")({
  component: OfferRoute,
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

function OfferRoute() {
  return <OfferPage />;
}
