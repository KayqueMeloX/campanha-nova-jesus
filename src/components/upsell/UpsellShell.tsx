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
      <div className="bg-primary px-4 py-2 text-center text-xs font-semibold text-primary-foreground sm:text-sm">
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
  price: string;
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
}

/** Price box with buy button and "no thanks" link. */
export function OfferCard({ price, regularPrice, buyHref, buyLabel, note, declineLabel, onDecline, children, oneClick, onBuyClick, declineHref }: OfferCardProps) {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl border-2 border-primary bg-card p-6">
      {children}
      {regularPrice && (
        <p className="text-muted-foreground">Regular price <span className="line-through">{regularPrice}</span></p>
      )}
      <p className="text-5xl font-bold text-primary">{price}</p>
      {oneClick ?? (
        <a key={buyHref} href={buyHref} onClick={onBuyClick} className="block w-full rounded-xl bg-primary px-5 py-4 text-base font-bold text-primary-foreground shadow-lg transition-opacity hover:opacity-90">
          {buyLabel}
        </a>
      )}
      <p className="text-xs text-muted-foreground">{note ?? "Instant digital access · Secure checkout · 30-day money-back guarantee"}</p>
      {declineHref ? (
        <a key={declineHref} href={declineHref} className="text-xs text-muted-foreground underline underline-offset-4">
          {declineLabel}
        </a>
      ) : (
        <button type="button" onClick={onDecline} className="text-xs text-muted-foreground underline underline-offset-4">
          {declineLabel}
        </button>
      )}
    </div>
  );
}
