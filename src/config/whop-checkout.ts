/**
 * Checkout URLs for the four kits on /ds.
 * seed — Seed of Faith Essential Blessing Kit ($27)
 * roots — Family and Provision Kit ($47)
 * harvest — Restoration Kit ($77)
 * legacy — Complete Kingdom Kit ($100)
 *
 * Leave a string empty until that kit's checkout link is ready.
 * The sales page reads only this object. An empty string disables that buy button.
 */
export const whopCheckout: {
  seed: string;
  roots: string;
  harvest: string;
  legacy: string;
} = {
  seed: "",
  roots: "",
  harvest: "",
  legacy: "",
};
