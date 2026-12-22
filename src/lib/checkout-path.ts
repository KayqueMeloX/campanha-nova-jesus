/** Price-specific paths separate front-kit visits; upsells retain their existing keys. */
export const FRONT_CHECKOUT_TIERS = ["27", "47", "77", "100"] as const;

export type FrontCheckoutTier = (typeof FRONT_CHECKOUT_TIERS)[number];

/** Kit names used by older checkout links, each tied to one front price. */
const FRONT_KIT_ALIASES: Record<string, FrontCheckoutTier> = {
  seed: "27",
  roots: "47",
  harvest: "77",
  legacy: "100",
};

export function isFrontCheckoutTier(tier: string): tier is FrontCheckoutTier {
  return FRONT_CHECKOUT_TIERS.some((value) => value === tier);
}

/** A price (`27`) or kit name (`seed`) that belongs on the embedded front checkout. */
export function frontCheckoutTier(value: string): FrontCheckoutTier | undefined {
  const key = value.trim().toLowerCase();
  if (isFrontCheckoutTier(key)) return key;
  return FRONT_KIT_ALIASES[key];
}

export function checkoutTier(params: URLSearchParams, pathTier?: string): string {
  const raw = (
    pathTier ??
    (params.get("plan") ||
      params.get("seed") ||
      params.get("id") ||
      params.get("tier") ||
      params.get("amt") ||
      "27")
  ).trim();
  return frontCheckoutTier(raw) ?? raw;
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
