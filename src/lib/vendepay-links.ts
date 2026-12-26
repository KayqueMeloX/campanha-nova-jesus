import { checkoutPath, frontCheckoutTier, isFrontCheckoutTier } from "@/lib/checkout-path";

/**
 * VendePay hosted checkouts for the four front kits on `/offer` and the White Page `/`.
 * A `/checkout/<tier>` visit stays on Whop unless `gateway=vendepay` is present.
 * KashPay URLs stay in `kashpay-links.ts` for in-flight KashPay visits and the KashPay webhook.
 */
export const VENDEPAY_GATEWAY = "vendepay";

export const VENDEPAY_FRONT_LINKS: Readonly<Record<"27" | "47" | "77" | "100", string>> = {
  "27": "https://checkout.vendepay.com.br/c/b4fc3370-b0ae-4c84-805d-bbdf9af02f8b",
  "47": "https://checkout.vendepay.com.br/c/cb636cae-96ed-4826-9e45-f2258428f441",
  "77": "https://checkout.vendepay.com.br/c/698baf6d-f5d4-4a73-aad6-79af288e90de",
  "100": "https://checkout.vendepay.com.br/c/c824cf36-733d-4141-9095-63610d1f81b9",
};

export const VENDEPAY_PAYMENTS_COPY = "Payments are processed securely by VendePay.";
export const VENDEPAY_CHARGED_COPY = "Your payment was processed securely by VendePay.";

export type VendePayUpsellKey = "activation" | "activationDiscount" | "journey" | "protection";

/** Hosted VendePay checkouts for the four post-purchase offers. */
export const VENDEPAY_UPSELL_LINKS: Readonly<Record<VendePayUpsellKey, string>> = {
  activation: "https://checkout.vendepay.com.br/c/d5debc07-5947-4c5a-9edc-23d9a389669c",
  activationDiscount: "https://checkout.vendepay.com.br/c/5d777208-ff32-4b9f-8c58-c0f1d1b7c08d",
  journey: "https://checkout.vendepay.com.br/c/50b2f87b-94ac-4910-8463-6fc615258a22",
  protection: "https://checkout.vendepay.com.br/c/8a0d47d8-c247-4ff1-86f8-531aebdaa862",
};

export type VendePayVipKey = "vip147" | "vip197" | "vip297";

/** Hosted VendePay checkouts for the three VIP Blessing collections. */
export const VENDEPAY_VIP_LINKS: Readonly<Record<VendePayVipKey, string>> = {
  vip147: "https://checkout.vendepay.com.br/c/43d33fbe-ab76-499b-82da-5b23b0daf498",
  vip197: "https://checkout.vendepay.com.br/c/446cc8d6-a551-47f0-8009-1b75951ce64c",
  vip297: "https://checkout.vendepay.com.br/c/a313e399-c813-47c5-ac75-2c20ba72a612",
};

export function vendepayUpsellUrl(step: string): string | undefined {
  if (
    step === "activation" ||
    step === "activationDiscount" ||
    step === "journey" ||
    step === "protection"
  ) {
    return VENDEPAY_UPSELL_LINKS[step];
  }
  return undefined;
}

export function vendepayVipUrl(key: string): string | undefined {
  if (key === "vip147" || key === "vip197" || key === "vip297") {
    return VENDEPAY_VIP_LINKS[key];
  }
  return undefined;
}

/** Hosted VendePay URL for a front-kit price or alias, when one is configured. */
export function vendepayCheckoutUrl(tier: string): string | undefined {
  const key = frontCheckoutTier(tier);
  return key ? VENDEPAY_FRONT_LINKS[key] : undefined;
}

/** True when this checkout visit was opened from the live VendePay funnel. */
export function isVendePayFrontCheckout(search: string, tier?: string): boolean {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (params.get("gateway") !== VENDEPAY_GATEWAY) return false;
  if (!tier) return true;
  return Boolean(frontCheckoutTier(tier) || isFrontCheckoutTier(tier));
}

/** Front-kit buy buttons keep the /checkout/<tier> handoff and mark the VendePay gateway. */
export function offerCheckoutPath(tier: string, search = ""): string {
  const path = checkoutPath(tier, search);
  const url = new URL(path, "https://checkout.invalid");
  url.searchParams.set("gateway", VENDEPAY_GATEWAY);
  return `${url.pathname}${url.search}`;
}
