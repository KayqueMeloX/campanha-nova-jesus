import { createFileRoute, getRouteApi, notFound, useLocation } from "@tanstack/react-router";
import { CheckoutHandoff } from "@/components/CheckoutHandoff";
import { isFrontCheckoutTier } from "@/lib/checkout-path";

const CHECKOUT_FONTS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap";

export const Route = createFileRoute("/checkout_/$tier")({
  beforeLoad: ({ params }) => {
    if (!isFrontCheckoutTier(params.tier)) throw notFound();
  },
  component: TierCheckout,
  head: ({ params }) => ({
    meta: [
      { title: `Seed of Faith — $${params.tier} Secure Checkout` },
      {
        name: "description",
        content: "Complete your Seed of Faith order on this secure checkout.",
      },
      { property: "og:title", content: `Seed of Faith — $${params.tier} Secure Checkout` },
      {
        property: "og:description",
        content: "Secure payment for your digital Seed of Faith prayer guide.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "referrer", content: "no-referrer" },
      { name: "robots", content: "noindex" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: CHECKOUT_FONTS },
    ],
  }),
});

function TierCheckout() {
  const { tier } = getRouteApi("/checkout_/$tier").useParams();
  const search = useLocation({ select: (location) => location.searchStr });
  return <CheckoutHandoff tier={tier} search={search} />;
}
