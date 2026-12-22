import { WhopEmbeddedCheckout } from "@/components/WhopEmbeddedCheckout";
import { checkoutLink, gatewayCopy } from "@/lib/checkout-links";
import { checkoutTier } from "@/lib/checkout-path";
import { trackInitiateCheckout } from "@/lib/initiate-checkout";
import { whopEmbedPlanId } from "@/lib/whop-embed";
import { useEffect, useState } from "react";
import {
  buildClientReferenceId,
  fillStoredTracking,
  readTrackingGetter,
} from "@/lib/stripe-attribution";

export interface CheckoutHandoffProps {
  readonly tier?: string | undefined;
  /** Raw query string from the router, so the kit is known during server render. */
  readonly search?: string | undefined;
}

/** Front kits stay on the embedded Whop page. Upsells keep the hosted checkout redirect. */
export function CheckoutHandoff({ tier, search }: CheckoutHandoffProps) {
  if (tier && whopEmbedPlanId(tier)) return <WhopEmbeddedCheckout tier={tier} search={search} />;
  return <QueryCheckout tier={tier} search={search} />;
}

function resolvedTier(search: string, tier: string | undefined): string {
  return checkoutTier(new URLSearchParams(search), tier).trim();
}

function QueryCheckout({
  tier,
  search,
}: {
  readonly tier?: string | undefined;
  readonly search?: string | undefined;
}) {
  const [seed, setSeed] = useState<string | null>(() => {
    if (typeof search === "string") return resolvedTier(search, tier);
    if (typeof window === "undefined") return null;
    return resolvedTier(window.location.search, tier);
  });
  useEffect(() => {
    setSeed(resolvedTier(typeof search === "string" ? search : window.location.search, tier));
  }, [tier, search]);
  if (seed === null) return <div className="min-h-screen bg-[#0b1224]" aria-busy="true" />;
  if (whopEmbedPlanId(seed)) return <WhopEmbeddedCheckout tier={seed} search={search} />;
  return <HostedCheckoutRedirect tier={tier} active />;
}

function HostedCheckoutRedirect({
  tier,
  active,
}: {
  readonly tier?: string | undefined;
  readonly active: boolean;
}) {
  const [targetUrl, setTargetUrl] = useState(checkoutLink("27"));

  useEffect(() => {
    if (!active || typeof window === "undefined") return undefined;
    const search = window.location.search || "";
    const params = new URLSearchParams(search);
    const seed = checkoutTier(params, tier);
    const baseStripe = checkoutLink(seed.trim());

    const forwardParams = new URLSearchParams();
    params.forEach((val, key) => {
      if (key !== "plan" && key !== "seed" && key !== "id" && key !== "tier" && key !== "amt") {
        forwardParams.append(key, val);
      }
    });
    fillStoredTracking(forwardParams);

    // UTMify reads the creative only from Stripe's client_reference_id
    const ref = buildClientReferenceId(readTrackingGetter(params));
    if (ref && !forwardParams.get("client_reference_id"))
      forwardParams.set("client_reference_id", ref);

    const queryString = forwardParams.toString();
    const finalUrl = queryString
      ? `${baseStripe}${baseStripe.includes("?") ? "&" : "?"}${queryString}`
      : baseStripe;
    setTargetUrl(finalUrl);

    // One InitiateCheckout for the pixel and the server copy. UTMify uses its own pixel.
    trackInitiateCheckout(seed.trim());

    // Direct navigation to Stripe (escapes all iframes, no-referrer strips origin)
    const doRedirect = () => {
      try {
        if (window.top && window.top !== window) {
          window.top.location.href = finalUrl;
          return;
        }
      } catch {
        // A cross-origin parent frame cannot be read; this document still navigates.
      }
      try {
        window.location.replace(finalUrl);
      } catch {
        window.location.href = finalUrl;
      }
    };

    // Long enough for the pixel and beacon requests to leave before the page unloads.
    const timer = setTimeout(doRedirect, 750);
    return () => clearTimeout(timer);
  }, [tier, active]);

  return (
    <div className="min-h-screen bg-[#0b0c10] text-[#e0e2ec] flex flex-col items-center justify-center p-5 font-sans">
      <div className="bg-[#141721] border border-[#232738] rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
        <div className="w-12 h-12 border-4 border-amber-400/20 border-t-[#f3c34e] rounded-full animate-spin mx-auto mb-5" />
        <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full px-3.5 py-1 text-xs font-semibold mb-4">
          256-bit SSL Encrypted Connection
        </span>
        <h1 className="text-xl font-bold text-white mb-2">Securing Your Checkout</h1>
        <p className="text-sm text-gray-400 mb-6">
          Please wait while we connect you to our encrypted payment gateway...
        </p>
        <a
          href={targetUrl}
          target="_top"
          className="checkout-btn go-to-checkout inline-block w-full bg-[#f3c34e] hover:bg-[#e0a91d] text-[#121008] font-bold text-base py-3 px-5 rounded-xl shadow-lg transition-colors"
        >
          Proceed to Checkout &rarr;
        </a>
      </div>
      <footer className="mt-8 text-center text-xs text-gray-500 max-w-sm leading-relaxed">
        <p>{gatewayCopy().payments}</p>
        <p>&copy; 2026 Time to Blessing. All rights reserved.</p>
      </footer>
    </div>
  );
}
