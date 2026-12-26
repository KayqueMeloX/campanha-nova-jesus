import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { OfferCard, UpsellShell } from "@/components/upsell/UpsellShell";
import { upsellCheckoutUrl } from "@/lib/upsell-flow";
import { prefersWhopUpsell, whopCheckoutUrl } from "@/lib/whop-links";
import {
  followKashPayUpsell,
  kashpayFunnelSearch,
  kashpayUpsellHref,
  prefersKashPayUpsell,
} from "@/lib/kashpay-session";
import {
  followVendePayUpsell,
  vendepayFunnelSearch,
  vendepayUpsellHref,
  prefersVendePayUpsell,
} from "@/lib/vendepay-session";
import { WhopBuyButton } from "@/components/upsell/WhopBuyButton";
import { MUNDPAY_UPSELL_SCRIPT, followUpsellLink, funnelKit, oneClickUrl, type FunnelKit } from "@/lib/mundpay-upsell-links";
import vslVideo from "@/assets/funnel/faith_journey_message.mp4";
import vslCover from "@/assets/funnel/faith_journey_cover.jpg";
import phoneImg from "@/assets/funnel/faith_sanctuary_phone.jpg";

export const Route = createFileRoute("/faith-journey")({
  component: FaithJourney,
  head: () => ({
    scripts: [{ src: MUNDPAY_UPSELL_SCRIPT, defer: true }],
    meta: [
      { title: "Sanctuary VIP Lifetime Pass — $37 One-Time" },
      { name: "description", content: "Get lifetime access to Faith Daily Sanctuary for one payment of $37. No subscription, no monthly fees, with a 30-day money-back guarantee." },
      { property: "og:title", content: "Sanctuary VIP Lifetime Pass — $37 One-Time" },
      { property: "og:description", content: "Your daily faith companion with lifetime access. One payment of $37, no monthly fees, and a 30-day guarantee." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

/** Seconds of VSL before the offer appears. */
const REVEAL_AFTER = 60;

const FEATURES = [
  { title: "Sunrise Word", text: "A verse, a short reflection and a declaration to speak over your day — in under 5 minutes." },
  { title: "Sanctuary SOS", text: "Worry, panic, lost hope, a restless night — open a ready prayer for that exact moment." },
  { title: "Answered-Prayer Journal", text: "Write each request, tap \"answered\" when God moves, and watch your record of His faithfulness grow." },
  { title: "Your Private Vault", text: "Your guidance and every plan you unlock, with a built-in audio player." },
];
const ALONE = ["The habit fades after 3–4 busy mornings", "Anxiety wins the late-night battles", "Your materials get lost in your inbox", "No record of how God has answered you"];
const WITH = ["5 quiet minutes ready every morning", "An SOS prayer in your pocket for hard moments", "Everything you own in one place", "A growing journal of answered prayers"];
const FAQ = [
  { q: "Will I be charged today?", a: "Yes. You pay $37 once for your Sanctuary VIP Lifetime Pass. There is no free trial, subscription or automatic renewal." },
  { q: "Do I need to download anything?", a: "No. The Sanctuary opens right in your phone's browser." },
  { q: "Will I ever pay a monthly fee?", a: "No. Your pass gives you lifetime access to the Sanctuary for one payment. No monthly or annual fees." },
  { q: "What if it is not right for me?", a: "Your purchase is covered by our 30-day money-back guarantee. Contact support within 30 days to request a refund." },
  { q: "Is this different from my 90-Day Plan?", a: "Yes. The plan is a guide you download. The Sanctuary is a daily companion." },
];

function FaithJourney() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [kit, setKit] = useState<FunnelKit | null>(null);
  const [whop, setWhop] = useState(false);
  const [kashpay, setKashpay] = useState(false);
  const [vendepay, setVendepay] = useState(false);
  useEffect(() => {
    const next = window.location.search;
    const useVendePay = prefersVendePayUpsell(next);
    const useKashPay = !useVendePay && prefersKashPayUpsell(next);
    const useWhop = !useVendePay && !useKashPay && prefersWhopUpsell(next);
    setSearch(next);
    setVendepay(useVendePay);
    setKashpay(useKashPay);
    setWhop(useWhop);
    setKit(useWhop || useKashPay || useVendePay ? null : funnelKit(next));
  }, []);
  const offer = (
    <OfferCard
      price="$37"
      buyHref={vendepay ? vendepayUpsellHref("journey", search) : kashpay ? kashpayUpsellHref("journey", search) : whop ? whopCheckoutUrl("journey") || upsellCheckoutUrl("journey", search) : kit ? oneClickUrl(kit, "u2") : upsellCheckoutUrl("journey", search)}
      onBuyClick={vendepay ? (e) => followVendePayUpsell(e, "journey") : kashpay ? (e) => followKashPayUpsell(e, "journey") : whop || !kit ? undefined : (e) => followUpsellLink(e, "journey")}
      oneClick={whop ? <WhopBuyButton step="journey" label="Yes! Claim My Lifetime Sanctuary Pass ($37)" /> : undefined}
      declineHref={vendepay || kashpay || whop || !kit ? undefined : oneClickUrl(kit, "u2", true)}
      buyLabel="Yes! Claim My Lifetime Sanctuary Pass ($37)"
      note="One-time payment · No monthly fees · Lifetime access · 30-day money-back guarantee"
      declineLabel="No thanks, I'll walk my journey alone"
      onDecline={() => {
        const current = window.location.search;
        if (prefersVendePayUpsell(current)) {
          window.location.assign(`/faith-protection${vendepayFunnelSearch(current)}`);
          return;
        }
        if (prefersKashPayUpsell(current)) {
          window.location.assign(`/faith-protection${kashpayFunnelSearch(current)}`);
          return;
        }
        if (prefersWhopUpsell(current)) {
          window.location.assign(`/faith-protection${current}`);
          return;
        }
        navigate({ to: "/faith-protection" });
      }}
    >
      <h2 className="text-xl font-semibold text-primary">Sanctuary VIP Lifetime Pass</h2>
      <p className="text-sm text-muted-foreground">No subscription required. Unlock your daily Sanctuary with a single payment.</p>
    </OfferCard>
  );
  return (
    <UpsellShell
      eyebrow="Your one-time lifetime invitation"
      title={<>Your daily Sanctuary. <span className="text-primary">Yours for life.</span></>}
      videoSrc={vslVideo}
      videoPoster={vslCover}
      revealAfter={REVEAL_AFTER}
    >
      <div className="space-y-10">
        <p className="rounded-xl border border-primary bg-card p-4 text-sm font-semibold text-primary">If the video mentions a subscription, this special member offer replaces it: one payment of <span translate="no">$37</span> for lifetime access. No trial and no recurring charges.</p>
        <img src={phoneImg} alt="Faith Daily Sanctuary app on a phone" width={420} height={420} className="mx-auto w-full max-w-sm rounded-2xl border-2 border-primary" />
        {offer}
        <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-primary">{f.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-2">
          <ul className="space-y-2 rounded-xl border border-border bg-card p-5">
            <li className="font-bold">Walking alone</li>
            {ALONE.map((t) => <li key={t} className="flex gap-2 text-sm"><span className="text-destructive">✕</span>{t}</li>)}
          </ul>
          <ul className="space-y-2 rounded-xl border-2 border-primary bg-card p-5">
            <li className="font-bold text-primary">With the Sanctuary</li>
            {WITH.map((t) => <li key={t} className="flex gap-2 text-sm"><span className="text-primary">✓</span>{t}</li>)}
          </ul>
        </div>
        <dl className="space-y-4 text-left">
          {FAQ.map((f) => (
            <div key={f.q} className="rounded-xl border border-border bg-card p-4">
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{f.a}</dd>
            </div>
          ))}
        </dl>
        {offer}
      </div>
    </UpsellShell>
  );
}
