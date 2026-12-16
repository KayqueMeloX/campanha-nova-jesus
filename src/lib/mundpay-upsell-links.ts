import type { MouseEvent } from "react";
import { UPSELL_VALUES } from "@/lib/checkout-links";
import { sendMetaEventBeacon } from "@/lib/meta-browser-signals";
import type { UpsellKey } from "@/lib/upsell-flow";

/** Mundpay native 1-click upsells: one link set per front kit, so the buyer's saved card is charged without a new checkout. */
export type FunnelKit = "seed" | "roots" | "harvest" | "legacy";
export type FunnelStep = "u1" | "d1" | "u2" | "u3";

export const MUNDPAY_UPSELL_SCRIPT = "https://upsell.mundpay.com/link.js";

export const MUNDPAY_UPSELL_LINKS: Record<FunnelKit, Record<FunnelStep, string>> = {
  seed: { u1: "01a28071-d4f2-704b-accb-e49dec53ccd2", d1: "01a28072-6864-72da-8d01-a7ae833e9311", u2: "01a28072-8748-7260-be35-259e40ff8b10", u3: "01a28072-a1ee-715d-b523-778e0329f615" },
  roots: { u1: "01a28073-5580-73f2-ab87-7dcd6bccaa05", d1: "01a28073-73f1-707b-b116-e0df0f6b93ea", u2: "01a28073-8cc4-73ff-9e31-3b158fa9ab7d", u3: "01a28073-e2ea-703a-8293-165bda9aed88" },
  harvest: { u1: "01a28074-42cd-7212-8737-694692581bb9", d1: "01a28074-5e8a-713e-8ef2-1c433c98a469", u2: "01a28074-a751-713d-b6d0-4453ba31628a", u3: "01a28074-c60a-721f-bfeb-78287fc0197a" },
  legacy: { u1: "01a28075-2344-71b4-9a3a-793e881eb49d", d1: "01a28075-3c83-7021-8de3-7c1fe6901871", u2: "01a28075-8493-711c-a4bb-b9f7d070c9ef", u3: "01a28075-a121-725e-a806-8b6a2d708d5c" },
};

const KIT_STORAGE_KEY = "jc_upsell_k";

function isFunnelKit(value: string | null): value is FunnelKit {
  return value === "seed" || value === "roots" || value === "harvest" || value === "legacy";
}

/** Kit named by `?k=` (remembered for the rest of the funnel), else the remembered one, else null. Browser only. */
export function funnelKit(search: string): FunnelKit | null {
  const fromUrl = new URLSearchParams(search).get("k");
  if (isFunnelKit(fromUrl)) {
    try { sessionStorage.setItem(KIT_STORAGE_KEY, fromUrl); } catch { /* storage unavailable */ }
    return fromUrl;
  }
  try {
    const stored = sessionStorage.getItem(KIT_STORAGE_KEY);
    return isFunnelKit(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** Mundpay 1-click accept (or decline) URL for one step of a kit's funnel. */
export function oneClickUrl(kit: FunnelKit, step: FunnelStep, decline = false): string {
  return "https://checkout.mundpay.com/upsell-payment?l=" + MUNDPAY_UPSELL_LINKS[kit][step] + (decline ? "&action=decline" : "");
}

/** Buy click on a 1-click link: sends the InitiateCheckout the /checkout page would have sent, then follows the link. */
export function followUpsellLink(e: MouseEvent<HTMLAnchorElement>, plan: UpsellKey): void {
  e.preventDefault();
  // Read at click time: Mundpay's link.js rewrites the href after render.
  const href = e.currentTarget.href;
  const value = UPSELL_VALUES[plan];
  const eventId = `ic_${plan}_${Date.now()}`;
  try {
    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
    fbq?.("track", "InitiateCheckout", { ...(value !== undefined ? { value } : {}), currency: "USD" }, { eventID: eventId });
  } catch {
    // Tracking must never block the purchase.
  }
  sendMetaEventBeacon({ eventName: "InitiateCheckout", eventId, ...(value !== undefined ? { value } : {}), currency: "USD" });
  window.setTimeout(() => { window.location.href = href; }, 300);
}
