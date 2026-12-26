import { describe, expect, it } from "vitest";
import { claimRecovery, recoveryCheckoutUrl, recoveryUrl } from "./back-redirect";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); },
    removeItem: (key) => { map.delete(key); }, clear: () => map.clear(), key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; } };
}

describe("back redirect safeguards", () => {
  it("shows recovery only once per tab", () => {
    const storage = memoryStorage();
    expect(claimRecovery(storage)).toBe(true);
    expect(claimRecovery(storage)).toBe(false);
  });
  it("preserves creative attribution and never carries payment confirmation", () => {
    const url = recoveryUrl("?utm_content=creative%7C123&fbclid=click1&sck=ad123&paid=true&order_id=abc&email=private");
    expect(url).toBe("/payment-help?utm_content=creative%7C123&fbclid=click1&sck=ad123");
  });
  it("uses the existing $47 tier instead of the original $100 or upsell", () => {
    expect(recoveryCheckoutUrl("?seed=100&plan=activation&utm_campaign=Christmas")).toBe("/checkout/47?utm_campaign=Christmas&gateway=vendepay");
  });
  it("fails open when storage is blocked", () => {
    const storage = memoryStorage();
    storage.setItem = () => { throw new Error("Blocked"); };
    expect(claimRecovery(storage)).toBe(false);
  });
});