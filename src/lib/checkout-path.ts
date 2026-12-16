/** Price-specific paths separate front-kit visits; upsells retain their existing keys. */
export const FRONT_CHECKOUT_TIERS = ["27", "47", "77", "100"] as const;

export function isFrontCheckoutTier(tier: string): boolean {
  return FRONT_CHECKOUT_TIERS.some((value) => value === tier);
}

export function checkoutTier(params: URLSearchParams, pathTier?: string): string {
  return pathTier ?? (params.get("plan") || params.get("seed") || params.get("id") || params.get("tier") || params.get("amt") || "27").trim();
}

export function checkoutPath(tier: string, search = ""): string {
  const params = new URLSearchParams(search);
  if (!isFrontCheckoutTier(tier)) {
    params.set("plan", tier);
    return `/checkout?${params.toString()}`;
  }
  // A stale selector must never override the kit represented by the path.
  for (const key of ["plan", "seed", "id", "tier", "amt"]) params.delete(key);
  const query = params.toString();
  return `/checkout/${tier}${query ? `?${query}` : ""}`;
}
