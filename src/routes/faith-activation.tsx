import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { OfferCard, RECEIVE_BUY_CLASS, UpsellShell } from "@/components/upsell/UpsellShell";
import { BlessingWheel } from "@/components/upsell/BlessingWheel";
import vslCover from "@/assets/funnel/faith_activation_cover.jpg";
import vslVideo from "@/assets/funnel/faith_activation_message.mp4";
import { assignLocation } from "@/lib/browser-nav";
import { declinedCheckoutHref } from "@/lib/whop-embed";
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

export const Route = createFileRoute("/faith-activation")({
  beforeLoad: ({ location }) => {
    const back = declinedCheckoutHref(location.searchStr);
    if (back) throw redirect({ href: back, replace: true });
  },
  component: FaithActivation,
  head: () => ({
    scripts: [{ src: MUNDPAY_UPSELL_SCRIPT, defer: true }],
    meta: [
      { title: "Your 90-Day Faith & Abundance Activation Plan" },
      { name: "description", content: "One-time offer for new members: a guided 90-day daily path of prayer, scripture and declarations." },
      { property: "og:title", content: "Your 90-Day Faith & Abundance Activation Plan" },
      { property: "og:description", content: "A guided 90-day daily path of prayer, scripture and declarations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap" },
    ],
  }),
});

const RECEIVE = [
  { icon: "📖", lead: "The 90-Day Sacred Activation Plan", rest: " — a 39-page daily guided journey" },
  { icon: "🌊", lead: "Three 30-day waves:", rest: " Wealth, Health and Love" },
  { icon: "🌅", lead: "Every day:", rest: " an Anchor Verse and a Morning Decree to speak aloud" },
  { icon: "✋", lead: "A small Daily Action", rest: " to put your faith into practice" },
  { icon: "🌙", lead: "An Evening Sealing Prayer", rest: " and a one-line gratitude note" },
  { icon: "📱", lead: "Added to your Members app", rest: " — instant access, also sent by email" },
] as const;

const ACTIVATION_BUY_LABEL = "YES — I want to continue my journey";

function FaithActivation() {
  const navigate = useNavigate();
  const [wheel, setWheel] = useState(false);
  const [search, setSearch] = useState("");
  const [kit, setKit] = useState<FunnelKit | null>(null);
  const [whop, setWhop] = useState(false);
  const [kashpay, setKashpay] = useState(false);
  const [vendepay, setVendepay] = useState(false);
  const [leaving, setLeaving] = useState(
    () => typeof window !== "undefined" && declinedCheckoutHref(window.location.search) !== undefined,
  );
  useEffect(() => {
    const next = window.location.search;
    const back = declinedCheckoutHref(next);
    if (back) {
      setLeaving(true);
      assignLocation(back);
      return;
    }
    const useVendePay = prefersVendePayUpsell(next);
    const useKashPay = !useVendePay && prefersKashPayUpsell(next);
    const useWhop = !useVendePay && !useKashPay && prefersWhopUpsell(next);
    setSearch(next);
    setVendepay(useVendePay);
    setKashpay(useKashPay);
    setWhop(useWhop);
    const k = useWhop || useKashPay || useVendePay ? null : funnelKit(next);
    setKit(k);
    // Mundpay sends the buyer back here with d=1 after a declined first offer: open the wheel right away.
    if (k && new URLSearchParams(next).get("d") === "1") setWheel(true);
  }, []);

  if (leaving) return <div className="min-h-screen bg-background" aria-busy="true" />;

  return (
    <>
    <UpsellShell
      eyebrow="A private message for you"
      title={<>Watch this short message from the Archangel <span className="text-primary">before you continue.</span></>}
      videoSrc={vslVideo}
      videoPoster={vslCover}
      revealAfter={60}
    >
      <OfferCard
        layout="receive"
        title="What you receive today"
        hidePrice
        cardNote="One-time payment · Instant digital access · 7-day money-back guarantee"
        buyHref={vendepay ? vendepayUpsellHref("activation", search) : kashpay ? kashpayUpsellHref("activation", search) : whop ? whopCheckoutUrl("activation") || upsellCheckoutUrl("activation", search) : kit ? oneClickUrl(kit, "u1") : upsellCheckoutUrl("activation", search)}
        onBuyClick={vendepay ? (e) => followVendePayUpsell(e, "activation") : kashpay ? (e) => followKashPayUpsell(e, "activation") : whop || !kit ? undefined : (e) => followUpsellLink(e, "activation")}
        oneClick={whop ? <WhopBuyButton step="activation" label={ACTIVATION_BUY_LABEL} className={RECEIVE_BUY_CLASS} /> : undefined}
        declineHref={vendepay || kashpay || whop || !kit ? undefined : oneClickUrl(kit, "u1", true)}
        buyLabel={ACTIVATION_BUY_LABEL}
        declineLabel="No thanks, I'll try to apply my Blueprint on my own"
        onDecline={() => setWheel(true)}
      >
        <ul className="mt-5 space-y-3 text-left text-sm">
          {RECEIVE.map((item) => (
            <li key={item.lead} className="flex items-start gap-2.5">
              <span aria-hidden="true" className="mt-0.5 shrink-0">{item.icon}</span>
              <span>
                <strong className="font-semibold text-foreground">{item.lead}</strong>
                <span className="text-muted-foreground">{item.rest}</span>
              </span>
            </li>
          ))}
        </ul>
      </OfferCard>
    </UpsellShell>
    {/* Outside the shell so it can open before the video reveals the offer; same theme tokens as the shell. */}
    <div className="theme-sanctuary text-foreground">
      <BlessingWheel
        open={wheel}
        buyHref={vendepay ? vendepayUpsellHref("activationDiscount", search) : kashpay ? kashpayUpsellHref("activationDiscount", search) : whop ? whopCheckoutUrl("activationDiscount") || upsellCheckoutUrl("activationDiscount", search) : kit ? oneClickUrl(kit, "d1") : upsellCheckoutUrl("activationDiscount", search)}
        onBuyClick={vendepay ? (e) => followVendePayUpsell(e, "activationDiscount") : kashpay ? (e) => followKashPayUpsell(e, "activationDiscount") : whop || !kit ? undefined : (e) => followUpsellLink(e, "activationDiscount")}
        declineHref={vendepay || kashpay || whop || !kit ? undefined : oneClickUrl(kit, "d1", true)}
        buyButton={whop ? <WhopBuyButton step="activationDiscount" variant="wheel" label="Claim my plan for $47" /> : undefined}
        onDecline={() => {
          const current = window.location.search;
          if (prefersVendePayUpsell(current)) {
            window.location.assign(`/faith-journey${vendepayFunnelSearch(current)}`);
            return;
          }
          if (prefersKashPayUpsell(current)) {
            window.location.assign(`/faith-journey${kashpayFunnelSearch(current)}`);
            return;
          }
          if (prefersWhopUpsell(current)) {
            window.location.assign(`/faith-journey${current}`);
            return;
          }
          navigate({ to: "/faith-journey" });
        }}
      />
    </div>
    </>
  );
}
