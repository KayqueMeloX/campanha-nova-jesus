import { createFileRoute } from "@tanstack/react-router";
import { CheckoutHandoff } from "@/components/CheckoutHandoff";

export const Route = createFileRoute("/checkout")({
  component: CheckoutHandoff,
  head: () => ({
    meta: [
      { title: "Seed of Faith — Secure Mundpay Checkout" },
      { name: "description", content: "Continue to the secure Mundpay checkout for your Seed of Faith guide." },
      { property: "og:title", content: "Seed of Faith — Secure Checkout" },
      { property: "og:description", content: "Secure payment for your digital Seed of Faith prayer guide." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "referrer", content: "no-referrer" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
  }),
});
