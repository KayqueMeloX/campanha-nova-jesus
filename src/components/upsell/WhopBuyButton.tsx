import { useRef, useState } from "react";
import { FALLBACK_CHECKOUT, UPSELL_VALUES } from "@/lib/checkout-links";
import { sendMetaEventBeacon } from "@/lib/meta-browser-signals";
import { whopArrivalFromSearch, whopCheckoutUrl, type WhopUpsellStep } from "@/lib/whop-links";

const CARD =
  "block w-full rounded-xl bg-primary px-5 py-4 text-base font-bold text-primary-foreground shadow-lg transition-opacity hover:opacity-90 disabled:opacity-60";
const WHEEL =
  "block w-full rounded-xl bg-primary px-5 py-4 font-bold text-primary-foreground disabled:opacity-60";

export function WhopBuyButton({
  step,
  label,
  variant = "card",
  className,
}: {
  step: WhopUpsellStep;
  label: string;
  variant?: "card" | "wheel";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [hold, setHold] = useState<string | null>(null);
  const lock = useRef(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={className ?? (variant === "wheel" ? WHEEL : CARD)}
      onClick={() => {
        if (lock.current) return;
        lock.current = true;
        setBusy(true);
        setHold(null);
        void purchase(step)
          .then((result) => {
            if (result === "pending") {
              lock.current = false;
              setBusy(false);
              setHold("Still processing — tap again");
              return;
            }
            window.location.href = result;
          })
          .catch(() => {
            lock.current = false;
            setBusy(false);
          });
      }}
    >
      {busy ? "Processing…" : (hold ?? label)}
    </button>
  );
}

async function purchase(step: WhopUpsellStep): Promise<string | "pending"> {
  const fallback = whopCheckoutUrl(step) || FALLBACK_CHECKOUT;
  const search = window.location.search;
  const arrival = whopArrivalFromSearch(search);
  const value = UPSELL_VALUES[step];
  const eventId = `ic_${step}_${Date.now()}`;
  try {
    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
    fbq?.(
      "track",
      "InitiateCheckout",
      { ...(value !== undefined ? { value } : {}), currency: "USD" },
      { eventID: eventId },
    );
  } catch {
    // Tracking must never block the purchase.
  }
  sendMetaEventBeacon({
    eventName: "InitiateCheckout",
    eventId,
    ...(value !== undefined ? { value } : {}),
    currency: "USD",
  });
  try {
    const response = await fetch("/api/public/whop-upsell", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ step, search, ...arrival }),
    });
    const data = (await response.json()) as {
      ok?: boolean;
      pending?: boolean;
      nextUrl?: unknown;
      fallbackUrl?: unknown;
    };
    if (data.pending === true && data.ok !== true) return "pending";
    return data.ok === true
      ? safeDestination(data.nextUrl, fallback)
      : safeDestination(data.fallbackUrl, fallback);
  } catch {
    return fallback;
  }
}

function safeDestination(url: unknown, fallback: string): string {
  if (typeof url !== "string" || url.length > 2048) return fallback;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    if (new URL(url).protocol === "https:") return url;
  } catch {
    return fallback;
  }
  return fallback;
}
