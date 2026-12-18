import { createFileRoute } from "@tanstack/react-router";
import { CheckoutHandoff } from "@/components/CheckoutHandoff";
import { gatewayCopy } from "@/lib/checkout-links";

export const Route = createFileRoute("/checkout")({
  component: CheckoutHandoff,
  head: () => ({
    meta: [
      { title: gatewayCopy().checkoutTitle },
      { name: "description", content: gatewayCopy().checkoutDescription },
      { property: "og:title", content: "Seed of Faith — Secure Checkout" },
      { property: "og:description", content: "Secure payment for your digital Seed of Faith prayer guide." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "referrer", content: "no-referrer" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
  }),
});
