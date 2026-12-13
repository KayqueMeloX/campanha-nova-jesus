import type { ReactNode } from "react";

import { DS24_NO, DS24_YES, DigistoreUpsell } from "@/components/ds/DigistoreScript";
import { VslPlayer } from "@/components/upsell/VslPlayer";
import { useTrackedHref } from "@/hooks/use-tracked-href";

export interface DsUpsellShellProps {
  eyebrow: string;
  title: ReactNode;
  /** Optional video above the offer. It never hides the offer. */
  videoSrc?: string;
  videoPoster?: string;
  children: ReactNode;
}

/** Layout for the Digistore24 upsell pages: bars, headline, optional video, offer always visible. */
export function DsUpsellShell({
  eyebrow,
  title,
  videoSrc,
  videoPoster,
  children,
}: DsUpsellShellProps) {
  return (
    <div className="theme-sanctuary min-h-screen bg-background text-foreground">
      <div className="bg-primary px-4 py-2 text-center text-xs font-semibold text-primary-foreground sm:text-sm">
        ⚠ Do not close this page or press the back button. Your spiritual journey is not yet
        complete.
      </div>
      <div className="border-b border-border bg-card px-4 py-3 text-center text-sm">
        ✅ Your order is confirmed. Your Digistore24 order confirmation with your access link has
        been sent to your email.
      </div>
      <main className="mx-auto max-w-2xl px-4 py-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">{title}</h1>
        {videoSrc ? (
          videoPoster ? (
            <VslPlayer src={videoSrc} poster={videoPoster} />
          ) : (
            <VslPlayer src={videoSrc} />
          )
        ) : null}
        <div className="mt-8">{children}</div>
        <DigistoreUpsell />
      </main>
      <footer className="pb-8 text-center text-xs text-muted-foreground">
        <p>
          Your order is processed by our online reseller Digistore24, which will appear on your bank
          statement.
        </p>
        <p className="mt-1">
          Your access link is in your Digistore24 order confirmation email. 60-day money-back
          guarantee.
        </p>
        <p className="mt-2">
          <a href="/imprint" className="underline">
            Imprint
          </a>{" "}
          ·{" "}
          <a href="/terms" className="underline">
            Terms
          </a>{" "}
          ·{" "}
          <a href="/privacy" className="underline">
            Privacy
          </a>{" "}
          ·{" "}
          <a href="/ds/refund" className="underline">
            Refund
          </a>
        </p>
      </footer>
    </div>
  );
}

export interface DsOfferCardProps {
  price: string;
  regularPrice?: string;
  yesLabel: string;
  noLabel: string;
  note?: string;
  children?: ReactNode;
}

/** Price box with the Digistore24 "Yes" button and a clearly visible "No" button below it. */
export function DsOfferCard({
  price,
  regularPrice,
  yesLabel,
  noLabel,
  note,
  children,
}: DsOfferCardProps) {
  const yesHref = useTrackedHref(DS24_YES);
  const noHref = useTrackedHref(DS24_NO);
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl border-2 border-primary bg-card p-6">
      {children}
      {regularPrice ? (
        <p className="text-muted-foreground">
          Regular price <span className="line-through">{regularPrice}</span>
        </p>
      ) : null}
      <p className="text-5xl font-bold text-primary" translate="no">
        {price}
      </p>
      <p className="text-sm text-muted-foreground">
        One-time payment of <span translate="no">{price}</span> USD. No subscription.
      </p>
      <a
        href={yesHref}
        className="block w-full rounded-xl bg-primary px-5 py-4 text-base font-bold text-primary-foreground shadow-lg transition-opacity hover:opacity-90"
      >
        {yesLabel}
      </a>
      <a
        href={noHref}
        className="block w-full rounded-xl border-2 border-border px-5 py-3 text-base font-semibold text-foreground transition-colors hover:bg-muted"
      >
        {noLabel}
      </a>
      <p className="text-xs text-muted-foreground">
        {note ??
          "Instant digital access · Secure checkout by Digistore24 · 60-day money-back guarantee"}
      </p>
    </div>
  );
}
