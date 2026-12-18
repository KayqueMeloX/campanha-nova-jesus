import { frontCheckoutTier, isFrontCheckoutTier } from "@/lib/checkout-path";
import { kitFor } from "@/lib/offer-kits";
import { fillStoredTracking } from "@/lib/stripe-attribution";
import { whopPlanId } from "@/lib/whop-links";

/** Front-kit embedded plan. The id itself lives on the product in whop-links.ts. */
export function whopEmbedPlanId(tier: string): string | undefined {
  if (!isFrontCheckoutTier(tier)) return undefined;
  return whopPlanId(tier);
}

/** Title and subtitle taken from the offer kit already shown for this price. */
export function embeddedPlanCopy(tier: string): { title: string; subtitle: string } | undefined {
  const kit = kitFor(tier);
  if (!kit) return undefined;
  return {
    title: `${kit.title} — ${kit.prayers} Sacred Prayers`,
    subtitle: kit.name,
  };
}

const RETURN_KEYS = [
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
] as const;

const BACK_DROP = new Set([
  "plan",
  "seed",
  "id",
  "tier",
  "amt",
  "gateway",
  "payment",
  "status",
  "retry",
  "state_id",
  "receipt_id",
  "payment_id",
  "membership_id",
  "member_id",
]);

/** URL params plus any attribution the landing page stored. */
export function withStoredTracking(search: string): URLSearchParams {
  const params = new URLSearchParams(search.replace(/^\?/, ""));
  fillStoredTracking(params);
  return params;
}

/** Back to the offer, keeping campaign and quiz params and dropping checkout selectors. */
export function offerBackHref(search: string): string {
  const incoming = new URLSearchParams(search.replace(/^\?/, ""));
  const out = new URLSearchParams();
  incoming.forEach((value, key) => {
    if (BACK_DROP.has(key) || value.length > 500) return;
    out.append(key, value);
  });
  const query = out.toString();
  return `/offer${query ? `?${query}` : ""}`;
}

/** UTMs Whop's embed accepts. Keys must start with `utm_`. */
export function whopUtmRecord(params: URLSearchParams): Record<string, string> | undefined {
  const utm: Record<string, string> = {};
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ] as const) {
    const value = params.get(key);
    if (value && value.length <= 500) utm[key] = value;
  }
  return Object.keys(utm).length > 0 ? utm : undefined;
}

/** Campaign fields for `<Checkout attribution>`. Named UTMs match Whop's attribution input. */
export interface WhopCheckoutAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
}

export function whopCheckoutAttribution(
  params: URLSearchParams,
): WhopCheckoutAttribution | undefined {
  const utm = whopUtmRecord(params);
  if (!utm) return undefined;
  return {
    ...(utm["utm_source"] ? { utmSource: utm["utm_source"] } : {}),
    ...(utm["utm_medium"] ? { utmMedium: utm["utm_medium"] } : {}),
    ...(utm["utm_campaign"] ? { utmCampaign: utm["utm_campaign"] } : {}),
    ...(utm["utm_term"] ? { utmTerm: utm["utm_term"] } : {}),
    ...(utm["utm_content"] ? { utmContent: utm["utm_content"] } : {}),
  };
}

export type WhopReturnStatus = "succeeded" | "failed" | "canceled";

/** Outcome Whop appends to `returnUrl` after an off-site step such as 3DS. */
export function whopReturnStatus(search: string): WhopReturnStatus | undefined {
  const status = new URLSearchParams(search.replace(/^\?/, "")).get("status")?.trim().toLowerCase();
  if (status === "succeeded" || status === "failed" || status === "canceled") return status;
  return undefined;
}

export function isCheckoutRetry(search: string): boolean {
  const retry = new URLSearchParams(search.replace(/^\?/, "")).get("retry")?.trim().toLowerCase();
  return retry === "failed" || retry === "canceled";
}

/**
 * Where a failed or canceled off-site return goes. A successful return stays on
 * the upsell; these two statuses must not be treated as a paid front kit.
 */
export function declinedCheckoutHref(search: string): string | undefined {
  const status = whopReturnStatus(search);
  if (status !== "failed" && status !== "canceled") return undefined;
  const incoming = new URLSearchParams(search.replace(/^\?/, ""));
  const raw = (
    incoming.get("plan") ||
    incoming.get("seed") ||
    incoming.get("id") ||
    incoming.get("tier") ||
    incoming.get("amt") ||
    "27"
  ).trim();
  const tier = frontCheckoutTier(raw) ?? "27";
  const out = new URLSearchParams();
  for (const key of RETURN_KEYS) {
    const value = incoming.get(key);
    if (value && value.length <= 500) out.set(key, value);
  }
  const email = (incoming.get("email") ?? "").trim().toLowerCase();
  if (email.includes("@") && email.length <= 254) out.set("email", email);
  out.set("retry", status);
  return `/checkout/${tier}?${out.toString()}`;
}

export interface EmbedReturnExtra {
  receiptId?: string | undefined;
}

/** Where a finished front-kit payment continues, with the ad click and the Whop receipt. */
export function faithActivationReturnUrl(
  origin: string,
  search: string,
  tier: string,
  extra?: EmbedReturnExtra,
): string {
  const incoming = new URLSearchParams(search.replace(/^\?/, ""));
  const out = new URLSearchParams();
  out.set("gateway", "whop");
  if (isFrontCheckoutTier(tier)) out.set("plan", tier);
  for (const key of RETURN_KEYS) {
    const value = incoming.get(key);
    if (value && value.length <= 500) out.set(key, value);
  }
  const email = (incoming.get("email") ?? "").trim().toLowerCase();
  if (email.includes("@") && email.length <= 254) out.set("email", email);
  const receipt = (extra?.receiptId ?? "").trim();
  if (receipt && receipt.length <= 80) {
    out.set("receipt_id", receipt);
    out.set("payment_id", receipt);
  }
  const base = origin.replace(/\/$/, "");
  return `${base}/faith-activation?${out.toString()}`;
}
