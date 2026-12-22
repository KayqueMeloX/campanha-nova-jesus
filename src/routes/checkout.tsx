import { createFileRoute, useLocation } from "@tanstack/react-router";
import { CheckoutHandoff } from "@/components/CheckoutHandoff";
import { gatewayCopy } from "@/lib/checkout-links";

const CHECKOUT_FONTS =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap";

function CheckoutPage() {
  const search = useLocation({ select: (location) => location.searchStr });
  return <CheckoutHandoff search={search} />;
}

export const Route = createFileRoute("/checkout")({
  component: CheckoutPage,
  head: () => ({
    meta: [
      { title: gatewayCopy().checkoutTitle },
      {
        name: "description",
        content: "Complete your Seed of Faith order on this secure checkout.",
      },
      { property: "og:title", content: "Seed of Faith — Secure Checkout" },
      {
        property: "og:description",
        content: "Secure payment for your digital Seed of Faith prayer guide.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "referrer", content: "no-referrer" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: CHECKOUT_FONTS },
    ],
  }),
});
