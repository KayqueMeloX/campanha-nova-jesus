import type { MouseEvent } from "react";
import type { OfferKit } from "@/lib/offer-kits";

export interface KitCardProps {
  kit: OfferKit;
  /** In-site checkout URL carrying the visitor's campaign parameters. */
  href: string;
  /** Final payment URL, exposed for the tracking scripts. */
  checkoutUrl: string;
  onCheckout: (amt: string, e: MouseEvent<HTMLAnchorElement>) => void;
}

/** Card wording chosen by the owner (same as the reference offer page), keyed by price. */
const KIT_LINES: Record<OfferKit["amt"], readonly string[]> = {
  "27": ["Faith & Abundance Blueprint – biblical study guide (PDF)", "Members area access"],
  "47": ["Everything in Seed of Faith", "7 daily devotional prayer audios (MP3)"],
  "77": ["Everything in Roots of Faith", "Guided family reflection material"],
  "100": ["Everything in Harvest of Faith", "Full devotional collection for the family"],
};

export function kitLines(kit: OfferKit): readonly string[] {
  return KIT_LINES[kit.amt];
}

/** One front-offer kit: picture, name and price, what it contains and its buy button. */
export function KitCard({ kit, href, checkoutUrl, onCheckout }: KitCardProps) {
  const headingId = `kit-${kit.amt}`;
  const price = <span translate="no" className="notranslate">{kit.price}</span>;
  return (
    <article aria-labelledby={headingId} className="relative flex flex-col gap-3">
      {kit.badge ? (
        <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-primary bg-card px-4 py-1 font-display text-sm font-bold text-primary shadow-lg">
          ⭐ {kit.badge}
        </span>
      ) : null}
      <a
        href={href}
        onClick={(e) => onCheckout(kit.amt, e)}
        data-checkout-url={checkoutUrl}
        className="checkout-btn go-to-checkout block w-full cursor-pointer transition-transform active:scale-[0.98]"
      >
        <img
          src={kit.img}
          alt={`${kit.title} ${kit.price}`}
          width={420}
          height={420}
          loading="lazy"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith(kit.fallback)) e.currentTarget.src = kit.fallback;
          }}
          className="aspect-square w-full rounded-2xl border-[3px] border-primary object-cover"
        />
      </a>

      <h3 id={headingId} className="font-display text-2xl font-bold text-primary">{kit.title} — {price}</h3>

      <ul className="flex flex-col gap-1.5 rounded-xl border border-primary/40 bg-card/60 p-4 text-left font-sans text-base">
        {kitLines(kit).map((line) => (
          <li key={line} className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-0.5 shrink-0 text-primary">✓</span>
            <span className="min-w-0">{line}</span>
          </li>
        ))}
      </ul>

      <a
        href={href}
        onClick={(e) => onCheckout(kit.amt, e)}
        data-checkout-url={checkoutUrl}
        className="checkout-btn go-to-checkout block w-full cursor-pointer rounded-xl bg-primary px-4 py-4 text-center font-sans text-lg font-bold text-primary-foreground no-underline shadow-lg transition-transform hover:brightness-105 active:translate-y-0.5"
      >
        Choose this Seed – {price} USD
      </a>
      <p className="font-sans text-xs text-muted-foreground">
        One-time charge of {price}. No subscription · 30-day money-back guarantee.
      </p>
    </article>
  );
}
