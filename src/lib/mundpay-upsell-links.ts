import type { MouseEvent } from "react";
import { UPSELL_VALUES } from "@/lib/checkout-links";
import { sendMetaEventBeacon } from "@/lib/meta-browser-signals";
import type { UpsellKey } from "@/lib/upsell-flow";

/** Mundpay native 1-click upsells: one link set per front kit, so the buyer's saved card is charged without a new checkout. */
export type FunnelKit = "seed" | "roots" | "harvest" | "legacy";
export type FunnelStep = "u1" | "d1" | "u2" | "u3";

export const MUNDPAY_UPSELL_SCRIPT = "https://upsell.mundpay.com/link.js";

export const MUNDPAY_UPSELL_LINKS: Record<FunnelKit, Record<FunnelStep, string>> = {
  seed: { u1: "01a26fbe-530a-7376-9589-09c1c5be1953", d1: "01a26fbf-3d9c-734c-b26e-072b467055d1", u2: "01a26fbf-ad71-725c-96d2-75f93e0cb53d", u3: "01a26fc0-4c8e-7132-acc9-d47fdc7c0612" },
  roots: { u1: "01a26fc0-d7ed-739f-80be-d3a9a26714bd", d1: "01a26fc1-2959-7277-a1e7-2a462b6d8b82", u2: "01a26fc1-429e-71db-8297-ff9ad208b813", u3: "01a26fc1-5edb-72de-8cbd-a0361f16ba5f" },
  harvest: { u1: "01a26fc1-ca90-7032-a1f4-f5210e3cb5ea", d1: "01a26fc1-e88f-7103-a715-962182642d9e", u2: "01a26fc2-37c4-7114-b5d3-6f1091e22951", u3: "01a26fc2-588e-7256-9129-96f18cf0bb4e" },
  legacy: { u1: "01a26fc3-65ee-72c1-b38b-0e0f20ed03ae", d1: "01a26fc4-03d3-715e-8648-eaeb184aae48", u2: "01a26fc4-1f89-705b-ace7-2e8536271ed7", u3: "01a26fc4-67f3-73d7-88f6-bc84046c1bcd" },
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
