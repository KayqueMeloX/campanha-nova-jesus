import { checkoutLink, gatewayCopy, UPSELL_VALUES } from "@/lib/checkout-links";
import { checkoutPath } from "@/lib/checkout-path";
import { whopEmbedPlanId } from "@/lib/whop-embed";
import { fillStoredTracking } from "@/lib/stripe-attribution";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/pay")({
  component: PaySlug,
  head: () => ({
    meta: [
      { title: "Secure Checkout" },
      { name: "referrer", content: "no-referrer" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    ],
  }),
});

function PaySlug() {
  const [targetUrl, setTargetUrl] = useState(checkoutLink("27"));

  useEffect(() => {
    if (typeof window !== "undefined") {
      const search = window.location.search || "";
      const params = new URLSearchParams(search);
      const seed = (
        params.get("plan") ||
        params.get("seed") ||
        params.get("id") ||
        params.get("tier") ||
        params.get("amt") ||
        "27"
      ).trim();
      if (whopEmbedPlanId(seed)) {
        const next = checkoutPath(seed, search);
        try {
          if (window.top && window.top !== window) {
            window.top.location.replace(next);
            return undefined;
          }
        } catch {
          // A cross-origin frame still navigates this document below.
        }
        window.location.replace(next);
        return undefined;
      }
      const baseStripe = checkoutLink(seed);

      const forwardParams = new URLSearchParams();
      params.forEach((val, key) => {
        if (key !== "plan" && key !== "seed" && key !== "id" && key !== "tier" && key !== "amt") {
          forwardParams.append(key, val);
        }
      });
      fillStoredTracking(forwardParams);

      const queryString = forwardParams.toString();
      const finalUrl = queryString
        ? `${baseStripe}${baseStripe.includes("?") ? "&" : "?"}${queryString}`
        : baseStripe;
      setTargetUrl(finalUrl);

      try {
        const fbq = (window as Window & { fbq?: (...args: unknown[]) => void }).fbq;
        if (typeof fbq === "function") {
          fbq("track", "InitiateCheckout", {
            value: UPSELL_VALUES[seed] ?? (Number(seed) || 27),
            currency: "USD",
          });
        }
      } catch {
        // Tracking must never block the hosted upsell redirect.
      }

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

      const timer = setTimeout(doRedirect, 900);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, []);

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
          className="inline-block w-full bg-[#f3c34e] hover:bg-[#e0a91d] text-[#121008] font-bold text-base py-3 px-5 rounded-xl shadow-lg transition-colors"
        >
          Proceed to Checkout &rarr;
        </a>
      </div>
      <footer className="mt-8 text-center text-xs text-gray-500 max-w-sm leading-relaxed">
        <p>{gatewayCopy().payments}</p>
        <p>&copy; 2026 Time to Thrive. All rights reserved.</p>
      </footer>
    </div>
  );
}
