// Checkout URLs for the four kits (fill in when available).
/**
 * Checkout URLs for the four kits on /ds.
 * Paste a full https link for each kit. An empty string disables that kit's buy button.
 */
export const whopCheckout = {
  seed: "",
  roots: "",
  harvest: "",
  legacy: "",
} as const;

export type CheckoutKitKey = keyof typeof whopCheckout;
