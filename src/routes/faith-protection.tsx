import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { OfferCard, RECEIVE_BUY_CLASS, UpsellShell } from "@/components/upsell/UpsellShell";
import { memberAppUrl, upsellCheckoutUrl } from "@/lib/upsell-flow";
import { MUNDPAY_LINKS } from "@/lib/checkout-links";
import { prefersWhopUpsell, whopCheckoutUrl } from "@/lib/whop-links";
import { followKashPayUpsell, kashpayUpsellHref, prefersKashPayUpsell } from "@/lib/kashpay-session";
import { followVendePayUpsell, vendepayUpsellHref, prefersVendePayUpsell } from "@/lib/vendepay-session";
import { WhopBuyButton } from "@/components/upsell/WhopBuyButton";
import { MUNDPAY_UPSELL_SCRIPT, followUpsellLink, funnelKit, oneClickUrl, type FunnelKit } from "@/lib/mundpay-upsell-links";
import vslVideo from "@/assets/funnel/faith_protection_message.mp4";
import vslCover from "@/assets/funnel/faith_protection_cover.jpg";

/** Seconds of VSL before the offer appears. */
const REVEAL_AFTER = 60;

export const Route = createFileRoute("/faith-protection")({
  component: FaithProtection,
  head: () => ({
    scripts: [{ src: MUNDPAY_UPSELL_SCRIPT, defer: true }],
    meta: [
      { title: "The 7 Holy Seals — Family Prayer Study" },
      { name: "description", content: "One-time offer for new members: a guided prayer study for your family's protection and peace." },
      { property: "og:title", content: "The 7 Holy Seals — Family Prayer Study" },
      { property: "og:description", content: "A guided prayer study for your family's protection and peace." },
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

const SHIELD = [
  { icon: "🛡️", lead: "The Seal of the Blood", rest: " — Home and family" },
  { icon: "🛡️", lead: "The Seal of the Name", rest: " — Authority over fear" },
  { icon: "🛡️", lead: "The Seal of the Word", rest: " — Mind and decisions" },
  { icon: "🛡️", lead: "The Seal of the Spirit", rest: " — Inner peace" },
  { icon: "🛡️", lead: "The Seal of the Armor", rest: " — Spiritual battles" },
  { icon: "🛡️", lead: "The Seal of the Angels", rest: " — Travel and daily protection" },
  { icon: "🛡️", lead: "The Seal of Provision", rest: " — Finances and work" },
  { icon: "🙏", lead: "Every seal includes", rest: " a verse, a prayer, a daily decree and a reflection" },
  { icon: "🌙", lead: "Psalm 91 closing prayer", rest: " for any night you feel afraid" },
] as const;

function FaithProtection() {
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
  return (
    <UpsellShell eyebrow="One final message for you" title={<>Watch this before you <span className="text-primary">enter your Sanctuary.</span></>}
      videoSrc={vslVideo}
      videoPoster={vslCover}
      revealAfter={REVEAL_AFTER}
    >
      <OfferCard
        layout="receive"
        title="Inside Heavenly Shield"
        price="$47"
        priceBelow
        cardNote="A 7-day prayer journey · Instant digital access · also sent by email"
        chargeNote="One-time charge of $47."
        note="Instant digital access · Secure checkout · 7-day money-back guarantee"
        buyHref={vendepay ? vendepayUpsellHref("protection", search) : kashpay ? kashpayUpsellHref("protection", search) : whop ? whopCheckoutUrl("protection") || upsellCheckoutUrl("protection", search) : kit ? oneClickUrl(kit, "u3") : upsellCheckoutUrl("protection", search)}
        onBuyClick={vendepay ? (e) => followVendePayUpsell(e, "protection") : kashpay ? (e) => followKashPayUpsell(e, "protection") : whop || !kit ? undefined : (e) => followUpsellLink(e, "protection")}
        declineHref={vendepay || kashpay || whop || !kit ? undefined : oneClickUrl(kit, "u3", true)}
        buyLabel="Yes — add the 7 Holy Seals for $47"
        oneClick={vendepay || kashpay ? undefined : whop ? <WhopBuyButton step="protection" label="Yes — add the 7 Holy Seals for $47" className={RECEIVE_BUY_CLASS} /> : !MUNDPAY_LINKS["protection"] ? <button type="button" disabled className="block w-full rounded-xl bg-muted px-5 py-4 text-base font-bold text-muted-foreground">Holy Seals checkout temporarily unavailable</button> : undefined}
        declineLabel="No thanks, take me to my Sanctuary"
        onDecline={() => { window.location.href = memberAppUrl(); }}
      >
        <ul className="mt-5 space-y-3 text-left text-sm">
          {SHIELD.map((item) => (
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
  );
}
