import { createFileRoute } from "@tanstack/react-router";

import { DsOfferCard, DsUpsellShell } from "@/components/ds/DsUpsellShell";

export const Route = createFileRoute("/ds/vip-pass")({
  component: DsVipPass,
  head: () => ({
    meta: [
      { title: "Sanctuary VIP Pass — $37 One-Time" },
      {
        name: "description",
        content:
          "Get access to Faith Daily Sanctuary for one payment of $37. No subscription, no monthly fees, with a 60-day money-back guarantee.",
      },
      { property: "og:title", content: "Sanctuary VIP Pass — $37 One-Time" },
      {
        property: "og:description",
        content:
          "Your daily faith companion. One payment of $37, no monthly fees, and a 60-day guarantee.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const FEATURES = [
  {
    title: "Sunrise Word",
    text: "A verse, a short reflection and a declaration to speak over your day — in under 5 minutes.",
  },
  {
    title: "Sanctuary SOS",
    text: "Worry, panic, lost hope, a restless night — open a ready prayer for that exact moment.",
  },
  {
    title: "Answered-Prayer Journal",
    text: 'Write each request, tap "answered" when God moves, and watch your record of His faithfulness grow.',
  },
  {
    title: "Your Private Vault",
    text: "Your guidance and every plan you unlock, with a built-in audio player.",
  },
];
const ALONE = [
  "The habit fades after 3–4 busy mornings",
  "Anxiety wins the late-night battles",
  "Your materials get lost in your inbox",
  "No record of how God has answered you",
];
const WITH = [
  "5 quiet minutes ready every morning",
  "An SOS prayer in your pocket for hard moments",
  "Everything you own in one place",
  "A growing journal of answered prayers",
];
const FAQ = [
  {
    q: "Will I be charged today?",
    a: "Yes. You pay $37 once for your Sanctuary VIP Pass. There is no free trial, subscription or automatic renewal.",
  },
  {
    q: "Do I need to download anything?",
    a: "No. The Sanctuary opens right in your phone's browser.",
  },
  {
    q: "Will I ever pay a monthly fee?",
    a: "No. Your pass is a single payment. No monthly or annual fees.",
  },
  {
    q: "What if it is not right for me?",
    a: "Your purchase is covered by our 60-day money-back guarantee. Contact support within 60 days to request a refund.",
  },
  {
    q: "Is this different from my 90-Day Plan?",
    a: "Yes. The plan is a guide you download. The Sanctuary is a daily companion.",
  },
];

function DsVipPass() {
  const offer = (
    <DsOfferCard
      price="$37"
      yesLabel="Yes! Claim My Sanctuary VIP Pass ($37)"
      note="One-time payment · No monthly fees · Secure checkout by Digistore24 · 60-day money-back guarantee"
      noLabel="No thanks, I'll walk my journey alone"
    >
      <h2 className="text-xl font-semibold text-primary">Sanctuary VIP Pass</h2>
      <p className="text-sm text-muted-foreground">
        No subscription required. Unlock your daily Sanctuary with a single payment.
      </p>
      <p className="text-sm text-muted-foreground">
        What you get: the Faith Daily Sanctuary Devotional (PDF) plus access to the Faith Daily
        Sanctuary web app in your browser (daily verse, prayers for hard moments, answered-prayer
        journal). Product <span translate="no">789719</span>.
      </p>
    </DsOfferCard>
  );
  return (
    <DsUpsellShell
      eyebrow="Your one-time member invitation"
      title={
        <>
          Your daily Sanctuary. <span className="text-primary">In your pocket.</span>
        </>
      }
      videoSrc="/media/faith-journey-message.mp4"
      videoPoster="/media/faith-journey-cover.jpg"
    >
      <div className="space-y-10">
        <p className="rounded-xl border border-primary bg-card p-4 text-sm font-semibold text-primary">
          If the video mentions a subscription, this special member offer replaces it: one payment
          of <span translate="no">$37</span>. No trial and no recurring charges.
        </p>
        <img
          src="/media/faith-sanctuary-phone.jpg"
          alt="Faith Daily Sanctuary app on a phone"
          width={420}
          height={420}
          className="mx-auto w-full max-w-sm rounded-2xl border-2 border-primary"
        />
        <p className="text-xs text-muted-foreground">
          Placeholder image — replace public/media/faith-sanctuary-phone.jpg.
        </p>
        {offer}
        <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-2">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-primary">{feature.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-2">
          <ul className="space-y-2 rounded-xl border border-border bg-card p-5">
            <li className="font-bold">Walking alone</li>
            {ALONE.map((text) => (
              <li key={text} className="flex gap-2 text-sm">
                <span className="text-destructive">✕</span>
                {text}
              </li>
            ))}
          </ul>
          <ul className="space-y-2 rounded-xl border-2 border-primary bg-card p-5">
            <li className="font-bold text-primary">With the Sanctuary</li>
            {WITH.map((text) => (
              <li key={text} className="flex gap-2 text-sm">
                <span className="text-primary">✓</span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <dl className="space-y-4 text-left">
          {FAQ.map((item) => (
            <div key={item.q} className="rounded-xl border border-border bg-card p-4">
              <dt className="font-semibold">{item.q}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{item.a}</dd>
            </div>
          ))}
        </dl>
        {offer}
      </div>
    </DsUpsellShell>
  );
}
