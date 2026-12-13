/**
 * Digistore24 checkout URLs.
 * Change a product link here — the offer buttons and the upsell flow read this file only.
 *
 * Kit buy buttons open the product order form in the same tab.
 * Upsell Yes/No buttons use DS24_YES / DS24_NO. digistore.js + digistoreUpsell()
 * attaches the current order to those links.
 */

export const DS24_PRODUCT_CHECKOUT = {
  kit27: "https://www.checkout-ds24.com/product/789712",
  kit47: "https://www.checkout-ds24.com/product/789713",
  kit77: "https://www.checkout-ds24.com/product/789714",
  kit100: "https://www.checkout-ds24.com/product/789715",
  activationPlan: "https://www.checkout-ds24.com/product/789717",
  activationOffer: "https://www.checkout-ds24.com/product/789718",
  vipPass: "https://www.checkout-ds24.com/product/789719",
  holySeals: "https://www.checkout-ds24.com/product/789720",
} as const;

/**
 * Psalm 91 Divine Shield Prayer Pack, $17. This is an order bump on the four
 * kit order forms, set in the Digistore24 panel. It has no button on this site.
 */
export const DS24_ORDER_BUMP = {
  id: 789716,
  name: "Psalm 91 Divine Shield Prayer Pack",
  price: 17,
} as const;

/** Pages the Digistore24 panel should point at. The live host is set in the panel, not here. */
export const DS24_SITE_PATHS = {
  sales: "/offer",
  thankYou: "/ds/order-confirmed",
  refund: "/ds/refund",
  activationPlan: "/ds/activation-plan",
  activationOffer: "/ds/activation-offer",
  vipPass: "/ds/vip-pass",
  holySeals: "/ds/holy-seals",
} as const;

export const DS24_YES = "https://www.checkout-ds24.com/answer/yes?template=light";
export const DS24_NO = "https://www.checkout-ds24.com/answer/no";

export const DS24_UPSELL_JS = "https://www.digistore24-scripts.com/service/digistore.js";

/** EN sales-page trusted badge (ID 50322). */
export const DS24_SALES_BADGE =
  "https://www.digistore24.com/trusted-badge/50322/ADECa9gZZwEU0CC/salespage";

/** EN thank-you trusted badge (ID 50323). */
export const DS24_THANKYOU_BADGE =
  "https://www.digistore24.com/trusted-badge/50323/oIih1B9wZW2sjbn/thankyoupage";

export interface KitOffer {
  readonly id: string;
  readonly price: number;
  readonly prayers: number;
  readonly checkoutUrl: string;
  readonly image: string;
  readonly imageAlt: string;
  readonly button: string;
  readonly name: string;
  readonly includes: readonly string[];
}

/** Digital prayer kits sold on /offer. Prayer counts: 60 / 120 / 180 / 240. */
export const KIT_OFFERS: readonly KitOffer[] = [
  {
    id: "kit27",
    price: 27,
    prayers: 60,
    checkoutUrl: DS24_PRODUCT_CHECKOUT.kit27,
    image: "/images/seed-27-new.webp",
    imageAlt: "Seed of Faith - $27",
    button: "This is the life I choose – $27",
    name: "Essential Blessing Kit",
    includes: [
      "Digital prayer kit — instant digital access, nothing is shipped",
      "60 Sacred Prayers e-book (PDF)",
      "Faith & Abundance Blueprint (PDF)",
      "Bonus PDF guides: Midnight Peace Prayers, 21-Day Provision Declarations, Faith Daily Sanctuary Devotional",
    ],
  },
  {
    id: "kit47",
    price: 47,
    prayers: 120,
    checkoutUrl: DS24_PRODUCT_CHECKOUT.kit47,
    image: "/images/seed-47-new.webp",
    imageAlt: "Seed of Faith - $47",
    button: "This is the life I choose – $47",
    name: "Family & Provision Kit",
    includes: [
      "Digital prayer kit — instant digital access, nothing is shipped",
      "120 Sacred Prayers e-book (PDF)",
      "Faith & Abundance Blueprint (PDF)",
      "3 bonus PDF guides",
      "7 devotional audio files (MP3)",
    ],
  },
  {
    id: "kit77",
    price: 77,
    prayers: 180,
    checkoutUrl: DS24_PRODUCT_CHECKOUT.kit77,
    image: "/images/seed-77-new.webp",
    imageAlt: "Seed of Faith - $77",
    button: "This is the life I choose – $77",
    name: "Restoration Kit",
    includes: [
      "Digital prayer kit — instant digital access, nothing is shipped",
      "180 Sacred Prayers e-book (PDF)",
      "Faith & Abundance Blueprint (PDF)",
      "Family Reflection Guide (PDF)",
      "3 bonus PDF guides",
      "7 devotional audio files (MP3)",
    ],
  },
  {
    id: "kit100",
    price: 100,
    prayers: 240,
    checkoutUrl: DS24_PRODUCT_CHECKOUT.kit100,
    image: "/images/seed-100-new.webp",
    imageAlt: "Seed of Faith - $100",
    button: "This is the life I choose – $100",
    name: "Complete Kingdom Kit",
    includes: [
      "Digital prayer kit — instant digital access, nothing is shipped",
      "240 Sacred Prayers e-book (PDF)",
      "Faith & Abundance Blueprint (PDF)",
      "Family Reflection Guide (PDF)",
      "Family Devotional Collection (PDF)",
      "3 bonus PDF guides",
      "7 devotional audio files (MP3)",
    ],
  },
];
