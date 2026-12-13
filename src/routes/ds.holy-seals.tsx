import { createFileRoute } from "@tanstack/react-router";

import { DsOfferCard, DsUpsellShell } from "@/components/ds/DsUpsellShell";

export const Route = createFileRoute("/ds/holy-seals")({
  component: DsHolySeals,
  head: () => ({
    meta: [
      { title: "The 7 Holy Seals — Family Prayer Study" },
      {
        name: "description",
        content:
          "One-time offer for new members: a guided prayer study for your family's protection and peace.",
      },
      { property: "og:title", content: "The 7 Holy Seals — Family Prayer Study" },
      {
        property: "og:description",
        content: "A guided prayer study for your family's protection and peace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function DsHolySeals() {
  return (
    <DsUpsellShell
      eyebrow="One final message for you"
      title={
        <>
          Watch this before you <span className="text-primary">enter your Sanctuary.</span>
        </>
      }
      videoSrc="/media/faith-protection-message.mp4"
      videoPoster="/media/faith-protection-cover.jpg"
    >
      <DsOfferCard
        price="$47"
        yesLabel="Yes — add the 7 Holy Seals for $47"
        noLabel="No thanks, take me to my order confirmation"
      >
        <p className="text-sm text-muted-foreground">
          The 7 Holy Seals: a digital PDF prayer study with seven guided family prayers, one for
          each day of the week. Instant download after purchase. Product{" "}
          <span translate="no">789720</span>.
        </p>
      </DsOfferCard>
    </DsUpsellShell>
  );
}
