import type { PrayerCount } from "@/lib/prayer-tiers";
import type { UpsellKey } from "@/lib/upsell-flow";

/**
 * Prism on Whop (`biz_5GhGV74BsevTjX`) and the live-gateway switch.
 *
 * `ACTIVE_GATEWAY` is `"whop"`: front kits, upsell checkout links and the
 * processor lines use these eight products. Mundpay URLs stay in checkout-links.ts
 * for an explicit mundpay lookup, and the Mundpay webhook stays registered.
 *
 * This catalog is the only place for the Whop account id, product ids, plan ids
 * and checkout URLs.
 */
export type GatewayName = "mundpay" | "whop";

export const ACTIVE_GATEWAY: GatewayName = "whop";

export const WHOP_COMPANY_ID = "biz_5GhGV74BsevTjX";

export type WhopProductKey =
  "27" | "47" | "77" | "100" | "activation" | "activationDiscount" | "journey" | "protection";

export type WhopUpsellStep = "activation" | "activationDiscount" | "journey" | "protection";

export interface WhopProduct {
  key: WhopProductKey;
  productId: string;
  planId: string;
  checkoutUrl: string;
  usd: number;
  role: "tier" | "upsell";
  prayers?: PrayerCount;
  upsell?: UpsellKey;
}

/** Account, product, plan and checkout URL for every Prism product. */
export const WHOP_PRODUCTS: readonly WhopProduct[] = [
  {
    key: "27",
    productId: "prod_gB4p8bUKTVf46",
    planId: "plan_DEt9VeGJo2lnE",
    checkoutUrl: "https://whop.com/checkout/plan_DEt9VeGJo2lnE",
    usd: 27,
    role: "tier",
    prayers: 60,
  },
  {
    key: "47",
    productId: "prod_CWa3hU4ZyZzV6",
    planId: "plan_QSznw7Pz2QRAa",
    checkoutUrl: "https://whop.com/checkout/plan_QSznw7Pz2QRAa",
    usd: 47,
    role: "tier",
    prayers: 120,
  },
  {
    key: "77",
    productId: "prod_NzoFu3XeZdRRP",
    planId: "plan_MjjpxpUVJ6h2b",
    checkoutUrl: "https://whop.com/checkout/plan_MjjpxpUVJ6h2b",
    usd: 77,
    role: "tier",
    prayers: 180,
  },
  {
    key: "100",
    productId: "prod_wLLE1Vgdcwtug",
    planId: "plan_FUMCE8scKDHCb",
    checkoutUrl: "https://whop.com/checkout/plan_FUMCE8scKDHCb",
    usd: 100,
    role: "tier",
    prayers: 240,
  },
  {
    key: "activation",
    productId: "prod_5q4HJt3iVXAzY",
    planId: "plan_l68t61pIAioFQ",
    checkoutUrl: "https://whop.com/checkout/plan_l68t61pIAioFQ",
    usd: 97,
    role: "upsell",
    upsell: "activation",
  },
  {
    key: "activationDiscount",
    productId: "prod_LIfK8jjGAuTVU",
    planId: "plan_SwL8e0ihJkiOf",
    checkoutUrl: "https://whop.com/checkout/plan_SwL8e0ihJkiOf",
    usd: 47,
    role: "upsell",
    upsell: "activationDiscount",
  },
  {
    key: "journey",
    productId: "prod_dseEQUa4JJTJj",
    planId: "plan_PGicyV2nWFksm",
    checkoutUrl: "https://whop.com/checkout/plan_PGicyV2nWFksm",
    usd: 37,
    role: "upsell",
    upsell: "journey",
  },
  {
    key: "protection",
    productId: "prod_bVX9OYkaHJvH3",
    planId: "plan_1RohMsPcKugxg",
    checkoutUrl: "https://whop.com/checkout/plan_1RohMsPcKugxg",
    usd: 47,
    role: "upsell",
    upsell: "protection",
  },
];

export const WHOP_PRODUCT_BY_ID: Readonly<Record<string, WhopProduct>> = Object.fromEntries(
  WHOP_PRODUCTS.map((product) => [product.productId, product]),
);

const UPSELL_NEXT: Record<WhopUpsellStep, string> = {
  activation: "/faith-journey",
  activationDiscount: "/faith-journey",
  journey: "/faith-protection",
  protection: "/faith-app",
};

const ARRIVAL_KEYS = ["payment_id", "receipt_id", "membership_id", "member_id"] as const;
const FORWARDED_PARAMS = [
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
] as const;

const WHOP_PAYMENT_PARAM = /^pay_[A-Za-z0-9]+$/;

export function whopProduct(key: string): WhopProduct | undefined {
  return WHOP_PRODUCTS.find((product) => product.key === key);
}

/** Embedded checkout plan for a catalog product, when one is configured. */
export function whopPlanId(key: string): string | undefined {
  return whopProduct(key)?.planId;
}

export function whopCheckoutUrl(key: string): string | undefined {
  return whopProduct(key)?.checkoutUrl;
}

export function isWhopUpsellStep(value: string): value is WhopUpsellStep {
  return (
    value === "activation" ||
    value === "activationDiscount" ||
    value === "journey" ||
    value === "protection"
  );
}

/** True when this visit should charge through Whop instead of the Mundpay `?k=` links. */
export function prefersWhopUpsell(search: string): boolean {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (params.get("gateway") === "whop") return true;
  if (ARRIVAL_KEYS.some((key) => params.get(key))) return true;
  if (whopPaymentQuery(params.get("payment"))) return true;
  if (params.get("k")) return false;
  return ACTIVE_GATEWAY === "whop";
}

export interface WhopArrival {
  paymentId?: string | undefined;
  memberId?: string | undefined;
  membershipId?: string | undefined;
  email?: string | undefined;
}

/** Ids Whop appends to its redirect, plus an email when the page already has one. */
export function whopArrivalFromSearch(search: string): WhopArrival {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const paymentId =
    cleanId(params.get("payment_id")) ??
    cleanId(params.get("receipt_id")) ??
    whopPaymentQuery(params.get("payment"));
  const memberId = cleanId(params.get("member_id"));
  const membershipId = cleanId(params.get("membership_id"));
  const email = cleanEmail(params.get("email"));
  return {
    ...(paymentId ? { paymentId } : {}),
    ...(memberId ? { memberId } : {}),
    ...(membershipId ? { membershipId } : {}),
    ...(email ? { email } : {}),
  };
}

function whopPaymentQuery(value: string | null): string | undefined {
  const id = (value ?? "").trim();
  return WHOP_PAYMENT_PARAM.test(id) && id.length <= 80 ? id : undefined;
}

function cleanId(value: string | null): string | undefined {
  const id = (value ?? "").trim();
  return id && id.length <= 80 ? id : undefined;
}

function cleanEmail(value: string | null): string | undefined {
  const email = (value ?? "").trim().toLowerCase();
  return email.includes("@") && email.length <= 254 ? email : undefined;
}

/** Where a successful 1-click upsell continues, keeping the Whop visit and the ad click. */
export function whopUpsellNextUrl(
  step: WhopUpsellStep,
  extra?: WhopArrival & { search?: string | undefined },
): string {
  const out = new URLSearchParams();
  out.set("gateway", "whop");
  const incoming = new URLSearchParams((extra?.search ?? "").replace(/^\?/, ""));
  for (const key of FORWARDED_PARAMS) {
    const value = incoming.get(key);
    if (value && value.length <= 500) out.set(key, value);
  }
  const email = cleanEmail(extra?.email ?? null);
  const memberId = cleanId(extra?.memberId ?? null);
  const paymentId = cleanId(extra?.paymentId ?? null);
  if (email) out.set("email", email);
  if (memberId) out.set("member_id", memberId);
  if (paymentId) out.set("payment_id", paymentId);
  if (step === "protection") {
    out.set("paid", "true");
    out.set("delivery", "1");
  }
  return `${UPSELL_NEXT[step]}?${out.toString()}`;
}
