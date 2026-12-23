import type { MouseEvent } from "react";
import { UPSELL_VALUES } from "@/lib/checkout-links";
import { KASHPAY_GATEWAY, kashpayUpsellUrl } from "@/lib/kashpay-links";
import { sendMetaEventBeacon } from "@/lib/meta-browser-signals";
import { fillStoredTracking } from "@/lib/stripe-attribution";
import type { UpsellKey } from "@/lib/upsell-flow";
import { funnelKit } from "@/lib/mundpay-upsell-links";
import { prefersWhopUpsell, whopArrivalFromSearch } from "@/lib/whop-links";

/**
 * KashPay return URLs are fixed and carry no gateway marker. Remember the
 * KashPay visit on this browser before leaving for checkout, then read it
 * back on /faith-activation, /faith-journey and /faith-protection.
 *
 * Limits: a different device, a private window, or blocked storage/cookies
 * cannot see the marker, so a bare return then falls through to Whop.
 */
export const KASHPAY_GATEWAY_KEY = "faith_checkout_gateway";
export const KASHPAY_TRACKING_KEY = "faith_checkout_tracking";
export const KASHPAY_PENDING_KEY = "faith_kashpay_pending";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

const TRACKING_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "fbclid",
  "gclid",
  "ttclid",
  "xcod",
  "sck",
  "src",
  "fbc",
  "fbp",
  "email",
  "client_reference_id",
] as const;

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

function writeCookie(name: string, value: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

function storedGateway(): string | undefined {
  try {
    const saved = localStorage.getItem(KASHPAY_GATEWAY_KEY);
    if (saved) return saved;
  } catch {
    // Fall through to the cookie.
  }
  return readCookie(KASHPAY_GATEWAY_KEY);
}

function storedTracking(): URLSearchParams {
  const out = new URLSearchParams();
  try {
    const saved = JSON.parse(localStorage.getItem(KASHPAY_TRACKING_KEY) || "null") as Record<
      string,
      unknown
    > | null;
    if (saved && typeof saved === "object") {
      for (const key of TRACKING_KEYS) {
        const value = saved[key];
        if (typeof value === "string" && value && value.length <= 500) out.set(key, value);
      }
    }
  } catch {
    // Ignore unreadable tracking.
  }
  return out;
}

function collectTracking(search: string): URLSearchParams {
  const incoming = new URLSearchParams(search.replace(/^\?/, ""));
  fillStoredTracking(incoming);
  const merged = storedTracking();
  incoming.forEach((value, key) => {
    if ((TRACKING_KEYS as readonly string[]).includes(key) && value && value.length <= 500) {
      merged.set(key, value);
    }
  });
  return merged;
}

/** Marks the checkout the buyer just left, so the bare KashPay return can fire the pixel. */
export function rememberKashPayPending(step: "front" | UpsellKey): void {
  try {
    localStorage.setItem(KASHPAY_PENDING_KEY, JSON.stringify({ step, t: Date.now() }));
  } catch {
    // Storage can be blocked; the webhook still records the sale.
  }
}

/** Persist KashPay as the live gateway and keep campaign params for the bare return URLs. */
export function rememberKashPayVisit(search = ""): void {
  const tracking = collectTracking(search);
  try {
    localStorage.setItem(KASHPAY_GATEWAY_KEY, KASHPAY_GATEWAY);
    localStorage.setItem(
      KASHPAY_TRACKING_KEY,
      JSON.stringify(Object.fromEntries(tracking.entries())),
    );
  } catch {
    // Cookie still records the gateway when localStorage is blocked.
  }
  writeCookie(KASHPAY_GATEWAY_KEY, KASHPAY_GATEWAY);
}

/** Drop a leftover KashPay marker when this visit is clearly a Whop return. */
export function rememberWhopVisit(): void {
  try {
    localStorage.setItem(KASHPAY_GATEWAY_KEY, "whop");
  } catch {
    // Cookie still records the gateway.
  }
  writeCookie(KASHPAY_GATEWAY_KEY, "whop");
}

function hasWhopReturn(search: string): boolean {
  const params = new URLSearchParams(search.replace(/^\?/, ""));
  if (params.get("gateway") === "whop") return true;
  const arrival = whopArrivalFromSearch(search);
  return Boolean(arrival.paymentId || arrival.memberId || arrival.membershipId);
}

/** True when this upsell visit belongs to a KashPay front purchase. */
export function prefersKashPayUpsell(search: string): boolean {
  const params = new URLSearchParams(search.replace(/^\?/, ""));
  if (hasWhopReturn(search)) {
    rememberWhopVisit();
    return false;
  }
  if (params.get("k") || funnelKit(search)) return false;
  if (params.get("gateway") === KASHPAY_GATEWAY) {
    rememberKashPayVisit(search);
    return true;
  }
  return storedGateway() === KASHPAY_GATEWAY;
}

/** Query string restored from the current URL plus any tracking saved before checkout. */
export function kashpayFunnelSearch(search: string): string {
  const tracking = collectTracking(search);
  const query = tracking.toString();
  return query ? `?${query}` : "";
}

/** Hosted KashPay upsell URL with UTMs, click ids and email when present. */
export function kashpayUpsellHref(step: UpsellKey, search: string): string {
  const base = kashpayUpsellUrl(step);
  if (!base) return "/support";
  const tracking = collectTracking(search);
  const query = tracking.toString();
  return query ? `${base}?${query}` : base;
}

/** Buy click: remember the KashPay visit, send InitiateCheckout once, then open KashPay. */
export function followKashPayUpsell(e: MouseEvent<HTMLAnchorElement>, plan: UpsellKey): void {
  e.preventDefault();
  rememberKashPayVisit(typeof window === "undefined" ? "" : window.location.search);
  rememberKashPayPending(plan);
  const href = e.currentTarget.href;
  const value = UPSELL_VALUES[plan];
  const eventId = `ic_${plan}_${Date.now()}`;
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
  window.setTimeout(() => {
    window.location.href = href;
  }, 300);
}

/** Keep Whop detection unchanged for buyers who are not on the KashPay path. */
export function prefersWhopUpsellAfterKashPay(search: string): boolean {
  return !prefersKashPayUpsell(search) && prefersWhopUpsell(search);
}
