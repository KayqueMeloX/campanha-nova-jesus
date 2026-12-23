import { checkoutPath, frontCheckoutTier, isFrontCheckoutTier } from "@/lib/checkout-path";

/**
 * KashPay hosted checkouts for the four front kits on `/offer` and the White Page `/`.
 * KashPay cannot be framed (`X-Frame-Options: DENY`), so /checkout redirects here.
 * A `/checkout/<tier>` visit stays on Whop unless `gateway=kashpay` is present.
 */
export const KASHPAY_GATEWAY = "kashpay";

export const KASHPAY_FRONT_LINKS: Readonly<Record<"27" | "47" | "77" | "100", string>> = {
  "27": "https://checkout.kashpay.com.br/checkout/checkout-1798058520142",
  "47": "https://checkout.kashpay.com.br/checkout/checkout-1798058586059",
  "77": "https://checkout.kashpay.com.br/checkout/checkout-1798058595236",
  "100": "https://checkout.kashpay.com.br/checkout/checkout-1798058604289",
};

export const KASHPAY_PAYMENTS_COPY = "Payments are processed securely by KashPay.";
export const KASHPAY_CHARGED_COPY = "Your payment was processed securely by KashPay.";

export type KashPayUpsellKey = "activation" | "activationDiscount" | "journey" | "protection";

/** Hosted KashPay checkouts for the four post-purchase offers. */
export const KASHPAY_UPSELL_LINKS: Readonly<Record<KashPayUpsellKey, string>> = {
  activation: "https://checkout.kashpay.com.br/checkout/checkout-1798059183203",
  activationDiscount: "https://checkout.kashpay.com.br/checkout/checkout-1798059233060",
  journey: "https://checkout.kashpay.com.br/checkout/checkout-1798059258294",
  protection: "https://checkout.kashpay.com.br/checkout/checkout-1798059274871",
};

export function kashpayUpsellUrl(step: string): string | undefined {
  if (
    step === "activation" ||
    step === "activationDiscount" ||
    step === "journey" ||
    step === "protection"
  ) {
    return KASHPAY_UPSELL_LINKS[step];
  }
  return undefined;
}

/** Hosted KashPay URL for a front-kit price or alias, when one is configured. */
export function kashpayCheckoutUrl(tier: string): string | undefined {
  const key = frontCheckoutTier(tier);
  return key ? KASHPAY_FRONT_LINKS[key] : undefined;
}

/** True when this checkout visit was opened from the /offer funnel. */
export function isKashPayFrontCheckout(search: string, tier?: string): boolean {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (params.get("gateway") !== KASHPAY_GATEWAY) return false;
  if (!tier) return true;
  return Boolean(frontCheckoutTier(tier) || isFrontCheckoutTier(tier));
}

/** Front-kit buy buttons keep the /checkout/<tier> handoff and mark the KashPay gateway. */
export function offerCheckoutPath(tier: string, search = ""): string {
  const path = checkoutPath(tier, search);
  const url = new URL(path, "https://checkout.invalid");
  url.searchParams.set("gateway", KASHPAY_GATEWAY);
  return `${url.pathname}${url.search}`;
}
