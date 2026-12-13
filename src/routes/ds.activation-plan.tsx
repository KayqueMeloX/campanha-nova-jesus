import { createFileRoute } from "@tanstack/react-router";

import { DsOfferCard, DsUpsellShell } from "@/components/ds/DsUpsellShell";

export const Route = createFileRoute("/ds/activation-plan")({
  component: DsActivationPlan,
  head: () => ({
    meta: [
      { title: "Your 90-Day Faith & Abundance Activation Plan" },
      {
        name: "description",
        content:
          "One-time offer for new members: a guided 90-day daily path of prayer, scripture and declarations.",
      },
      { property: "og:title", content: "Your 90-Day Faith & Abundance Activation Plan" },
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

function DsActivationPlan() {
  return (
    <DsUpsellShell
      eyebrow="A private message for you"
      title={
        <>
          Watch this short message from the Archangel{" "}
          <span className="text-primary">before you continue.</span>
        </>
      }
      videoSrc="/media/faith-activation-message.mp4"
      videoPoster="/media/faith-activation-cover.jpg"
    >
      <DsOfferCard
        regularPrice="$197"
        price="$97"
        yesLabel="Yes — add my 90-Day Activation Plan for $97"
        noLabel="No thanks, I'll try to apply my Blueprint on my own"
      >
        <ul className="space-y-2 text-left text-sm">
          {INCLUDES.map((item) => (
            <li key={item}>✓ {item}</li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          Format: digital PDF plan (instant download). Includes a printable progress tracker.
          Product <span translate="no">789717</span>.
        </p>
      </DsOfferCard>
    </DsUpsellShell>
  );
}
