import { createFileRoute } from "@tanstack/react-router";

import { DsOfferCard, DsUpsellShell } from "@/components/ds/DsUpsellShell";

export const Route = createFileRoute("/ds/activation-offer")({
  component: DsActivationOffer,
  head: () => ({
    meta: [
      { title: "Your 90-Day Faith & Abundance Activation Plan — Special Offer" },
      {
        name: "description",
        content:
          "Special offer for new members: a guided 90-day daily path of prayer, scripture and declarations for $47.",
      },
      {
        property: "og:title",
        content: "Your 90-Day Faith & Abundance Activation Plan — Special Offer",
      },
      {
        property: "og:description",
        content: "A guided 90-day daily path of prayer, scripture and declarations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const INCLUDES = [
  "90 days of guided morning prayers",
  "A daily scripture and reflection",
  "Weekly declarations to speak aloud",
  "Printable 90-day progress tracker",
];

function DsActivationOffer() {
  return (
    <DsUpsellShell
      eyebrow="Wait — a special offer for new members"
      title={
        <>
          Get your 90-Day Activation Plan for{" "}
          <span className="text-primary" translate="no">
            $47 instead of $97
          </span>
        </>
      }
    >
      <DsOfferCard
        regularPrice="$97"
        price="$47"
        yesLabel="Yes — add my 90-Day Activation Plan for $47"
        noLabel="No thanks, I'll give up this discount"
      >
        <ul className="space-y-2 text-left text-sm">
          {INCLUDES.map((item) => (
            <li key={item}>✓ {item}</li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Format: digital PDF plan (instant download). Includes a printable progress tracker.
          Product <span translate="no">789718</span>.
        </p>
      </DsOfferCard>
    </DsUpsellShell>
  );
}
