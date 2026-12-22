/**
 * Checkout links for every buy button.
 * Live checkout follows `ACTIVE_GATEWAY` in `whop-links.ts`.
 * `"whop"` sends the same buttons, and the processor lines below, to the
 * Prism products. Mundpay URLs stay here for an explicit mundpay lookup.
 * Empty values fall back to the support page so no button ever breaks.
 */
import { ACTIVE_GATEWAY, whopCheckoutUrl, type GatewayName } from "@/lib/whop-links";

export { ACTIVE_GATEWAY };

export const MUNDPAY_LINKS: Record<string, string> = {
  "27": "https://checkout.mundpay.com/01a20f28-5c62-7096-b0dc-ad271dfb3b93",
  "47": "https://checkout.mundpay.com/01a213d2-be00-736c-aab1-b861e17e4ea9",
  "77": "https://checkout.mundpay.com/01a213da-ea60-7399-a43b-6999815c8937",
  "100": "https://checkout.mundpay.com/01a213df-e59f-71ec-b914-859eeb17cb34",
  activation: "https://checkout.mundpay.com/01a213ef-53cf-717b-9f77-c552791d6456",
  activationDiscount: "https://checkout.mundpay.com/01a213fa-643b-73f7-a5f4-63c80913b32f",
  journey: "https://checkout.mundpay.com/01a21917-8712-73dc-af0f-ed41e90f0dda?ref=",
  protection: "https://checkout.mundpay.com/01a26a66-df6d-729c-8292-c65950962e9d?ref=",
  vip147: "https://checkout.mundpay.com/01a28f75-f2ff-7051-8b9c-b25310f60060",
  vip197: "https://checkout.mundpay.com/01a28f76-ee92-723c-8e47-d06bc6b38cb1",
  vip297: "https://checkout.mundpay.com/01a28f77-5855-70d5-960c-c198f36a0d08",
};

/** USD amounts shared by checkout entry points and post-purchase offers. */
export const UPSELL_VALUES: Readonly<Record<string, number>> = {
  activation: 97,
  activationDiscount: 47,
  journey: 37,
  protection: 47,
  vip147: 147,
  vip197: 197,
  vip297: 297,
};

export const FALLBACK_CHECKOUT = "/support";

export function checkoutLinkForGateway(gateway: GatewayName, key: string): string {
  if (gateway === "whop") return whopCheckoutUrl(key) || MUNDPAY_LINKS[key] || FALLBACK_CHECKOUT;
  return MUNDPAY_LINKS[key] || FALLBACK_CHECKOUT;
}

export function checkoutLink(key: string): string {
  return checkoutLinkForGateway(ACTIVE_GATEWAY, key);
}

export interface GatewayCopy {
  /** Offer-page footer. */
  payments: string;
  /** Upsell-page footer. */
  billing: string;
  /** Order confirmation billing line. */
  chargedBy: string;
  checkoutTitle: string;
  checkoutDescription: string;
}

const MUNDPAY_COPY: GatewayCopy = {
  payments: "Payments are processed securely by Mundpay.",
  billing: "Billing is processed securely by Mundpay.",
  chargedBy: "Your payment was processed securely by Mundpay.",
  checkoutTitle: "Seed of Faith — Secure Mundpay Checkout",
  checkoutDescription: "Continue to the secure Mundpay checkout for your Seed of Faith guide.",
};

const WHOP_COPY: GatewayCopy = {
  payments: "Payments are processed securely by Whop.",
  billing: "Payments are processed securely by Whop.",
  chargedBy: "Your payment was processed securely by Whop.",
  checkoutTitle: "Seed of Faith — Secure Whop Checkout",
  checkoutDescription: "Continue to the secure Whop checkout for your Seed of Faith guide.",
};

export function gatewayCopyFor(gateway: GatewayName): GatewayCopy {
  return gateway === "whop" ? WHOP_COPY : MUNDPAY_COPY;
}

export function gatewayCopy(): GatewayCopy {
  return gatewayCopyFor(ACTIVE_GATEWAY);
}
