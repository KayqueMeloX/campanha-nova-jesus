import { UPSELL_VALUES } from "@/lib/checkout-links";
import { sendMetaEventBeacon } from "@/lib/meta-browser-signals";

type CheckoutWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  __icEventId?: string;
  __icFired?: boolean;
  __icBeaconSent?: boolean;
};

/** One InitiateCheckout for the pixel and the server copy. Safe to call once per page load. */
export function trackInitiateCheckout(seed: string): void {
  try {
    const w = window as CheckoutWindow;
    const value = UPSELL_VALUES[seed] ?? (Number(seed) || 27);
    const eventId = w.__icEventId || (w.__icEventId = `ic_${seed}_${Date.now()}`);
    if (typeof w.fbq === "function" && !w.__icFired) {
      w.__icFired = true;
      w.fbq("track", "InitiateCheckout", { value, currency: "USD" }, { eventID: eventId });
    }
    if (!w.__icBeaconSent) {
      w.__icBeaconSent = true;
      sendMetaEventBeacon({ eventName: "InitiateCheckout", eventId, value, currency: "USD" });
    }
  } catch {
    // Tracking must never block the checkout.
  }
}
