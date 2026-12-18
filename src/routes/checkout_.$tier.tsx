import { createFileRoute, getRouteApi, notFound } from "@tanstack/react-router";
import { CheckoutHandoff } from "@/components/CheckoutHandoff";
import { gatewayCopy } from "@/lib/checkout-links";
import { isFrontCheckoutTier } from "@/lib/checkout-path";

export const Route = createFileRoute("/checkout_/$tier")({
  beforeLoad: ({ params }) => {
    if (!isFrontCheckoutTier(params.tier)) throw notFound();
  },
  component: TierCheckout,
  head: ({ params }) => ({
    meta: [
      { title: `Seed of Faith — $${params.tier} Secure Checkout` },
      { name: "description", content: gatewayCopy().checkoutDescription },
      { property: "og:title", content: `Seed of Faith — $${params.tier} Secure Checkout` },
      { property: "og:description", content: "Secure payment for your digital Seed of Faith prayer guide." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "referrer", content: "no-referrer" },
      { name: "robots", content: "noindex" },
    ],
  }),
});

function TierCheckout() {
  const { tier } = getRouteApi("/checkout_/$tier").useParams();
  return <CheckoutHandoff tier={tier} />;
}
