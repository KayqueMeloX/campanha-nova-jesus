import { browserLookupKeys } from "./meta-signals";

/** Browser half of the server-side Lead / InitiateCheckout copy. Call only in the browser. */
export interface MetaBeaconEvent { eventName: "Lead" | "InitiateCheckout"; eventId: string; value?: number; currency?: "USD" }

function cookie(name: string): string | undefined {
  const match = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(document.cookie);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

/** Sends the event with the id the pixel used, so Meta counts it once. Never throws. */
export function sendMetaEventBeacon({ eventName, eventId, value, currency }: MetaBeaconEvent): void {
  try {
    const fbp = cookie("_fbp");
    const fbc = cookie("_fbc");
    let leadJson: string | null = null;
    try { leadJson = localStorage.getItem("lead"); } catch { leadJson = null; }
    const keys = browserLookupKeys({ search: window.location.search, leadJson, fbc: fbc ?? null });
    const body = JSON.stringify({
      event_name: eventName, event_id: eventId,
      ...(value !== undefined ? { value } : {}),
      ...(currency ? { currency } : {}),
      event_source_url: window.location.href.slice(0, 2000),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
      ...(keys.length ? { keys } : {}),
    });
    const url = "/api/public/meta-event";
    const queued = typeof navigator.sendBeacon === "function" && navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
    if (!queued) void fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  } catch {
    // Tracking must never block the checkout.
  }
}
