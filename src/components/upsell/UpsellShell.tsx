import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { VslPlayer } from "./VslPlayer";
import { gatewayCopy } from "@/lib/checkout-links";
import { KASHPAY_PAYMENTS_COPY } from "@/lib/kashpay-links";
import { prefersKashPayUpsell } from "@/lib/kashpay-session";
import { VENDEPAY_PAYMENTS_COPY } from "@/lib/vendepay-links";
import { prefersVendePayUpsell } from "@/lib/vendepay-session";
import { rememberPurchase } from "@/lib/upsell-flow";

export interface UpsellShellProps {
  eyebrow: string;
  title: ReactNode;
  /** Optional VSL (mp4/hosted video URL). Without it the offer shows immediately. */
  videoSrc?: string;
  videoPoster?: string;
  /** Seconds of video before the offer appears. */
  revealAfter?: number;
  children: ReactNode;
}

/** Shared layout for upsell pages: warning bar, headline, optional VSL with timed offer reveal. */
export function UpsellShell({ eyebrow, title, videoSrc, videoPoster, revealAfter = 0, children }: UpsellShellProps) {
  const [revealed, setRevealed] = useState(!videoSrc || revealAfter <= 0);
  const [billing, setBilling] = useState(gatewayCopy().billing);

  const revealIfReady = (seconds: number) => {
    if (!revealed && seconds >= revealAfter) setRevealed(true);
  };

  useEffect(() => {
    // Meta events for this page come from /purchase-tracker.js, loaded once in the root layout.
    rememberPurchase(window.location.search);
    if (prefersVendePayUpsell(window.location.search)) setBilling(VENDEPAY_PAYMENTS_COPY);
    else if (prefersKashPayUpsell(window.location.search)) setBilling(KASHPAY_PAYMENTS_COPY);
  }, []);

  return (
    <div className="theme-sanctuary min-h-screen bg-background text-foreground">
      <div className="bg-red-600 px-4 py-2 text-center text-xs font-semibold text-white sm:text-sm">
        ⚠ Do not close this page or press the back button. Your spiritual journey is not yet complete.
      </div>
      <div className="border-b border-border bg-card px-4 py-3 text-center text-sm">
        ✅ Your order is confirmed. Your guide was sent to your email.
      </div>
      <main className="mx-auto max-w-2xl px-4 py-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">{title}</h1>
        {videoSrc && (
          <VslPlayer
            src={videoSrc}
            poster={videoPoster}
            onProgress={revealIfReady}
            onError={() => setRevealed(true)}
          />
        )}
        <div className="mt-8">
          {!revealed && (
            <p className="text-sm text-muted-foreground">Keep watching — your next step will appear below the video.</p>
          )}
          {/* Keep buy anchors in the DOM so hosted and 1-click checkouts can resolve them before the VSL reveal. */}
          <div className={revealed ? "block" : "hidden"} hidden={!revealed}>
            {children}
          </div>
        </div>
      </main>
      <footer className="pb-8 text-center text-xs text-muted-foreground">
        <p>{billing}</p>
        <p className="mt-1">Your product download link is sent to your checkout email. 30-day money-back guarantee.</p>
        <p className="mt-2"><a href="/terms" className="underline">Terms</a> · <a href="/privacy" className="underline">Privacy</a> · <a href="/refund" className="underline">Refund</a></p>
      </footer>
    </div>
  );
}

export interface OfferCardProps {
  price?: string;
  regularPrice?: string;
  buyHref: string;
  buyLabel: string;
  note?: string;
  declineLabel: string;
  onDecline: () => void;
  children?: ReactNode;
  /** Optional custom buy button replacing the default link. */
  oneClick?: ReactNode;
  /** Runs on the default buy link's click (Mundpay 1-click links). */
  onBuyClick?: ((e: MouseEvent<HTMLAnchorElement>) => void) | undefined;
  /** When set, the decline is a link to this URL instead of a button. */
  declineHref?: string | undefined;
  /** "receive" puts the contents in a titled card and the CTA underneath, matching the first and $47 upsells. */
  layout?: "price" | "receive";
  /** Gold serif heading inside the receive card. */
  title?: string;
  /** Muted line at the bottom of the receive card. */
  cardNote?: string;
  /** Hide the large price. Used by the first upsell, whose CTA carries the invitation. */
  hidePrice?: boolean;
  /** Place the price between the receive card and the CTA. */
  priceBelow?: boolean;
  /** Extra muted line under the CTA, such as a one-time charge reminder. */
  chargeNote?: string;
}

export const RECEIVE_BUY_CLASS =
  "block w-full rounded-xl bg-primary px-5 py-4 text-base font-bold text-primary-foreground shadow-[0_0_28px_color-mix(in_oklab,var(--primary)_55%,transparent)] transition-opacity hover:opacity-90 disabled:opacity-60";

/** Price box with buy button and "no thanks" link. */
export function OfferCard({
  price,
  regularPrice,
  buyHref,
  buyLabel,
  note,
  declineLabel,
  onDecline,
  children,
  oneClick,
  onBuyClick,
  declineHref,
  layout = "price",
  title,
  cardNote,
  hidePrice = false,
  priceBelow = false,
  chargeNote,
}: OfferCardProps) {
  const decline = declineHref ? (
    <a key={declineHref} href={declineHref} className="text-xs text-muted-foreground underline underline-offset-4">
      {declineLabel}
    </a>
  ) : (
    <button type="button" onClick={onDecline} className="text-xs text-muted-foreground underline underline-offset-4">
      {declineLabel}
    </button>
  );

  if (layout === "receive") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="rounded-2xl border border-primary/45 bg-card px-5 py-6 text-left shadow-[0_0_40px_-24px_var(--primary)]">
          {title && <h2 className="text-center font-display text-2xl font-semibold text-primary">{title}</h2>}
          {children}
          {cardNote && <p className="mt-5 text-center text-xs text-muted-foreground">{cardNote}</p>}
        </div>
        {!hidePrice && priceBelow && price && (
          <p className="font-display text-5xl font-semibold text-primary">{price}</p>
        )}
        {oneClick ?? (
          <a key={buyHref} href={buyHref} onClick={onBuyClick} className={RECEIVE_BUY_CLASS}>
            {buyLabel}
          </a>
        )}
        {chargeNote && <p className="text-xs text-muted-foreground">{chargeNote}</p>}
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
        {decline}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl border-2 border-primary bg-card p-6">
      {children}
      {regularPrice && (
        <p className="text-muted-foreground">Regular price <span className="line-through">{regularPrice}</span></p>
      )}
      {price && <p className="text-5xl font-bold text-primary">{price}</p>}
      {oneClick ?? (
        <a key={buyHref} href={buyHref} onClick={onBuyClick} className="block w-full rounded-xl bg-primary px-5 py-4 text-base font-bold text-primary-foreground shadow-lg transition-opacity hover:opacity-90">
          {buyLabel}
        </a>
      )}
      <p className="text-xs text-muted-foreground">{note ?? "Instant digital access · Secure checkout · 30-day money-back guarantee"}</p>
      {decline}
    </div>
  );
}
