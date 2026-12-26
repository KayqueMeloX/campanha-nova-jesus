import { checkoutPath } from "./checkout-path";
import { VENDEPAY_GATEWAY } from "./vendepay-links";

/** Recovery is limited to one display per tab; storage failures leave navigation untouched. */
export const RECOVERY_USED_KEY = "faith_recovery_used";
export const CHECKOUT_RETURN_KEY = "faith_checkout_return";
const ATTRIBUTION_KEYS = ["fbclid", "fbc", "fbp", "xcod", "sck", "src", "client_reference_id"];

export function attributionParams(search: string): URLSearchParams {
  const out = new URLSearchParams();
  new URLSearchParams(search).forEach((value, key) => {
    if (key.startsWith("utm_") || ATTRIBUTION_KEYS.includes(key)) out.set(key, value);
  });
  return out;
}

export function recoveryUrl(search: string): string {
  const query = attributionParams(search).toString();
  return `/payment-help${query ? `?${query}` : ""}`;
}

export function recoveryCheckoutUrl(search: string): string {
  const params = attributionParams(search);
  params.set("gateway", VENDEPAY_GATEWAY);
  return checkoutPath("47", params.toString());
}

export function claimRecovery(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): boolean {
  try {
    if (storage.getItem(RECOVERY_USED_KEY)) return false;
    storage.setItem(RECOVERY_USED_KEY, "1");
    storage.removeItem(CHECKOUT_RETURN_KEY);
    return true;
  } catch { return false; }
}

