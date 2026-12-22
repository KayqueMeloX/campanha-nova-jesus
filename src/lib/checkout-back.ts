import { replaceLocation } from "@/lib/browser-nav";
import { offerBackHref } from "@/lib/whop-embed";

/** Same-tab origin of the pricing page that opened checkout. */
export const CHECKOUT_ORIGIN_KEY = "faith_checkout_origin";
/** Marks the parent history entry that must stay above Whop iframe navigations. */
export const CHECKOUT_BACK_GUARD = "faithCheckoutGuard";

const CHECKOUT_PATH = /^\/(checkout|pay)(\/|$)/;

function safeInternalPath(value: string): string | undefined {
  if (!value.startsWith("/") || value.startsWith("//") || value.length > 2000) return undefined;
  try {
    const url = new URL(value, "https://checkout.invalid");
    if (CHECKOUT_PATH.test(url.pathname)) return undefined;
    return `${url.pathname}${url.search}`;
  } catch {
    return undefined;
  }
}

/** Remember the pricing page so Back from checkout can restore it with UTMs intact. */
export function rememberCheckoutOrigin(
  href: string,
  storage: Pick<Storage, "setItem"> = sessionStorage,
): void {
  try {
    const url = new URL(href, typeof window === "undefined" ? "https://checkout.invalid" : window.location.origin);
    if (typeof window !== "undefined" && url.origin !== window.location.origin) return;
    const path = safeInternalPath(`${url.pathname}${url.search}`);
    if (path) storage.setItem(CHECKOUT_ORIGIN_KEY, path);
  } catch {
    // Storage or URL parsing failures keep the /offer fallback.
  }
}

/** Pricing page to restore: saved origin, then same-origin referrer, then /offer. */
export function checkoutReturnHref(
  search: string,
  storage: Pick<Storage, "getItem" | "setItem"> = sessionStorage,
  referrer = typeof document === "undefined" ? "" : document.referrer,
): string {
  try {
    const saved = safeInternalPath(storage.getItem(CHECKOUT_ORIGIN_KEY) ?? "");
    if (saved) return saved;
  } catch {
    // Fall through to the referrer and the offer URL.
  }
  if (referrer) rememberCheckoutOrigin(referrer, storage);
  try {
    const saved = safeInternalPath(storage.getItem(CHECKOUT_ORIGIN_KEY) ?? "");
    if (saved) return saved;
  } catch {
    // Fall through to the offer URL.
  }
  return offerBackHref(search);
}

function historyState(): Record<string, unknown> {
  const state = window.history.state;
  return state && typeof state === "object" ? { ...(state as Record<string, unknown>) } : {};
}

/**
 * Whop Elements iframes add joint-history entries and swallow Back without a
 * parent popstate. Keep a parent guard on top so the first Back restores checkout
 * to the pricing page instead of trapping the visitor or skipping it.
 */
export function installCheckoutBackGuard(returnHref: string): () => void {
  let leaving = false;
  let lastLen = 0;

  const armGuard = () => {
    if (leaving) return;
    const state = historyState();
    const guarded = state[CHECKOUT_BACK_GUARD] === true;
    if (guarded && window.history.length === lastLen) return;
    window.history.pushState({ ...state, [CHECKOUT_BACK_GUARD]: true }, "", window.location.href);
    lastLen = window.history.length;
  };

  const leave = () => {
    if (leaving) return;
    leaving = true;
    replaceLocation(returnHref);
  };

  const onPopState = () => {
    if (!window.location.pathname.startsWith("/checkout")) return;
    leave();
  };

  armGuard();
  const timer = window.setInterval(armGuard, 250);
  window.addEventListener("popstate", onPopState);
  return () => {
    leaving = true;
    window.clearInterval(timer);
    window.removeEventListener("popstate", onPopState);
  };
}
