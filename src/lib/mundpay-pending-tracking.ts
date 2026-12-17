/** Tracking kept from a non-paid Mundpay order and reused when the same buyer pays elsewhere. */
export const PENDING_TRACKING_KEYS = [
  "utm_source", "utm_campaign", "utm_medium", "utm_content", "utm_term",
  "src", "sck", "xcod", "fbclid", "fbc", "fbp", "client_reference_id",
] as const;

/** A pending order is worth keeping when it names the campaign or the creative. */
export function hasPendingUtms(tracking: Readonly<Record<string, string>>): boolean {
  return Boolean(tracking["utm_campaign"]?.trim() || tracking["utm_content"]?.trim());
}

/** Allowlisted keys only, with blank values dropped. */
export function cleanedTracking(tracking: Readonly<Record<string, string>>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of PENDING_TRACKING_KEYS) {
    const value = tracking[key]?.trim();
    if (value) out[key] = value;
  }
  return out;
}

/** Non-empty values on `primary` win. `fallback` fills only the keys primary left empty. */
export function mergeTracking(primary: Readonly<Record<string, string>>, fallback: Readonly<Record<string, string>>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(fallback)) {
    const trimmed = value.trim();
    if (trimmed) out[key] = trimmed;
  }
  for (const [key, value] of Object.entries(primary)) {
    const trimmed = value.trim();
    if (trimmed) out[key] = trimmed;
  }
  return out;
}
