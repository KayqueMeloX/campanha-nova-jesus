import { assignLocation } from "@/lib/browser-nav";
import { trackInitiateCheckout } from "@/lib/initiate-checkout";
import {
  embeddedPlanCopy,
  faithActivationReturnUrl,
  offerBackHref,
  whopEmbedPlanId,
  whopUtmRecord,
  withStoredTracking,
} from "@/lib/whop-embed";
import { Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";

type WhopEmbedComponent = ComponentType<{
  planId: string;
  theme: "light";
  environment: "production";
  returnUrl: string;
  utm?: Record<string, string>;
  themeOptions?: { accentColor?: string; backgroundColor?: string; borderRadius?: number };
  fallback?: ReactNode;
  onComplete?: (planId: string, receiptId?: string) => void;
}>;

function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[520px] flex-col items-center justify-center gap-4 px-6 py-12"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#ead9b4] border-t-[#a67c42]" />
      <p className="text-center font-[Manrope,sans-serif] text-sm text-[#6f5b3e]">
        Preparing your secure checkout…
      </p>
    </div>
  );
}

export function WhopEmbeddedCheckout({ tier }: { readonly tier: string }) {
  const planId = whopEmbedPlanId(tier);
  const copy = embeddedPlanCopy(tier);
  const [backHref, setBackHref] = useState("/offer");
  const [Embed, setEmbed] = useState<WhopEmbedComponent | null>(null);
  const [returnUrl, setReturnUrl] = useState<string | null>(null);
  const [utm, setUtm] = useState<Record<string, string> | undefined>(undefined);

  useEffect(() => {
    const tracking = withStoredTracking(window.location.search);
    setBackHref(offerBackHref(tracking.toString()));
    setReturnUrl(faithActivationReturnUrl(window.location.origin, tracking.toString(), tier));
    setUtm(whopUtmRecord(tracking));
    trackInitiateCheckout(tier);
    let cancelled = false;
    void import("@whop/checkout/react").then((mod) => {
      if (!cancelled) setEmbed(() => mod.WhopCheckoutEmbed as WhopEmbedComponent);
    });
    return () => {
      cancelled = true;
    };
  }, [tier]);

  if (!planId || !copy) return null;

  const complete = (receiptId?: string) => {
    const tracking = withStoredTracking(window.location.search);
    assignLocation(
      faithActivationReturnUrl(window.location.origin, tracking.toString(), tier, {
        receiptId,
      }),
    );
  };

  return (
    <div className="relative min-h-screen bg-[#0b1224] bg-[radial-gradient(ellipse_at_top,rgba(212,175,95,0.14),transparent_58%)] text-[#f6f0e4]">
      <a
        href={backHref}
        className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#12192c]/90 px-3 py-1.5 font-[Manrope,sans-serif] text-sm text-[#e7edf7] shadow-sm backdrop-blur-sm hover:bg-[#1a2438] sm:left-5 sm:top-5"
      >
        <span aria-hidden="true">←</span> Back
      </a>

      <main className="mx-auto flex w-full max-w-[440px] flex-col items-center px-4 pb-10 pt-16 sm:pt-14">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[#e0c27a] bg-[#e0c27a]/10 px-3.5 py-1 font-[Manrope,sans-serif] text-[11px] font-semibold tracking-[0.16em] text-[#f0d48a]">
          <span aria-hidden="true" className="text-[#f3c34e]">
            ✦
          </span>
          COMPLETE YOUR SACRED ORDER
        </p>

        <h1 className="mt-4 text-center font-['Cormorant_Garamond',serif] text-[2rem] font-semibold leading-tight text-[#fbf6ea] sm:text-[2.35rem]">
          {copy.title}
        </h1>
        <p className="mt-2 text-center font-[Manrope,sans-serif] text-sm leading-relaxed text-[#cbbfa8] sm:text-[15px]">
          {copy.subtitle}
        </p>

        <section
          aria-label="Secure checkout"
          className="mt-6 w-full overflow-hidden rounded-[28px] bg-[#fdf8ec] text-[#2b2416] shadow-[0_24px_70px_rgba(0,0,0,0.38)]"
        >
          <div className="bg-[#fff9eb]">
            {Embed && returnUrl ? (
              <Embed
                planId={planId}
                theme="light"
                environment="production"
                returnUrl={returnUrl}
                {...(utm ? { utm } : {})}
                themeOptions={{ accentColor: "gold", backgroundColor: "#fff9eb", borderRadius: 12 }}
                fallback={<CheckoutSkeleton />}
                onComplete={(_planId, receiptId) => complete(receiptId)}
              />
            ) : (
              <CheckoutSkeleton />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[#eadcc0] px-4 py-3.5 font-[Manrope,sans-serif] text-[13px] text-[#8a6840]">
            <span className="inline-flex items-center gap-1.5">
              <Lock aria-hidden="true" className="h-4 w-4 text-[#a67c42]" />
              256-bit SSL Encrypted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#a67c42]" />
              7-Day Money-Back Guarantee
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
