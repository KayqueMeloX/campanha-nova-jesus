import type { PrayerCount } from "@/lib/prayer-tiers";
import type { UpsellKey } from "@/lib/upsell-flow";

/**
 * Growth Compass on Whop (`biz_9GOcgfajMtmfdi`) and the live-gateway switch.
 *
 * `ACTIVE_GATEWAY` is `"whop"`: front kits, upsell checkout links and the
 * processor lines use these nine products. Mundpay URLs stay in checkout-links.ts
 * for an explicit mundpay lookup, and the Mundpay webhook stays registered.
 *
 * This catalog is the only place for the Whop company id, product ids, embedded
 * plan ids and checkout URLs. Swap them together when the business changes.
 */
export type GatewayName = "mundpay" | "whop";

export const ACTIVE_GATEWAY: GatewayName = "whop";

export const WHOP_COMPANY_ID = "biz_9GOcgfajMtmfdi";

export type WhopProductKey =
  | "27"
  | "47"
  | "77"
  | "100"
  | "activation"
  | "activationDiscount"
  | "journey"
  | "protection"
  | "psalm91";

export type WhopUpsellStep = "activation" | "activationDiscount" | "journey" | "protection";

export interface WhopProduct {
  key: WhopProductKey;
  productId: string;
  /** Embedded checkout plan. Set for the four front kits. */
  planId?: string;
  checkoutUrl: string;
  usd: number;
  role: "tier" | "upsell" | "bump";
  prayers?: PrayerCount;
  upsell?: UpsellKey;
}

/** Company, product, plan and checkout URL for every Growth Compass product. */
export const WHOP_PRODUCTS: readonly WhopProduct[] = [
  {
    key: "27",
    productId: "prod_96k49Zwtiijm6",
    planId: "plan_h6kzZx4M4hlfm",
    checkoutUrl: "https://whop.com/growth-compass-1e53/seed-of-faith-d6/",
    usd: 27,
    role: "tier",
    prayers: 60,
  },
  {
    key: "47",
    productId: "prod_YGJXYUObnUkHd",
    planId: "plan_WgR9HqeLeGyCj",
    checkoutUrl: "https://whop.com/growth-compass-1e53/roots-of-faith/",
    usd: 47,
    role: "tier",
    prayers: 120,
  },
  {
    key: "77",
    productId: "prod_JG1sdMkJErmBq",
    planId: "plan_6YhMHE49GXoXK",
    checkoutUrl:
      "https://whop.com/growth-compass-1e53/seed-of-faith-restoration-kit-180-sacred-prayers-bonus/",
    usd: 77,
    role: "tier",
    prayers: 180,
  },
  {
    key: "100",
    productId: "prod_TNOyNh3oVwhjj",
    planId: "plan_V8rEhPtalVvVs",
    checkoutUrl:
      "https://whop.com/growth-compass-1e53/seed-of-faith-complete-kingdom-kit-240-sacred-prayers-bonus/",
    usd: 100,
    role: "tier",
    prayers: 240,
  },
  {
    key: "activation",
    productId: "prod_DsBYcsCPaLcP0",
    checkoutUrl: "https://whop.com/growth-compass-1e53/90-day-faith-activation-plan-dd/",
    usd: 97,
    role: "upsell",
    upsell: "activation",
  },
  {
    key: "activationDiscount",
    productId: "prod_BH1hKnX4SHBjo",
    checkoutUrl: "https://whop.com/growth-compass-1e53/90-day-faith-activation-plan-special-price/",
    usd: 47,
    role: "upsell",
    upsell: "activationDiscount",
  },
  {
    key: "journey",
    productId: "prod_pHnyRT3H66r7L",
    checkoutUrl: "https://whop.com/growth-compass-1e53/sanctuary-vip-lifetime-pass/",
    usd: 37,
    role: "upsell",
    upsell: "journey",
  },
  {
    key: "protection",
    productId: "prod_l05UDirq6MerD",
    checkoutUrl: "https://whop.com/growth-compass-1e53/the-7-holy-seals-family-prayer-study-2e",
    usd: 47,
    role: "upsell",
    upsell: "protection",
  },
  {
    key: "psalm91",
    productId: "prod_n7H9vuIMOcgZd",
    checkoutUrl:
      "https://whop.com/growth-compass-1e53/psalm-91-divine-shield-emergency-warfare-prayer-pack/",
    usd: 17,
    role: "bump",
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
