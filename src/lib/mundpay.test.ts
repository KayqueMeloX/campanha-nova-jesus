import { describe, it, expect } from "vitest";
import { parseMundpaySale, productForOffer, type MundpayOffer } from "./mundpay";

describe("mundpay", () => {
  it("converts cents and reads customer", () => {
    const s = parseMundpaySale({ id: "a", amount: "2700", currency: "usd", status: "paid", customer: { email: "X@Y.com", name: "Ann" }, offers: [], tracking: { utm_source: "FB", src: null, utm_id: 99 } });
    expect(s.amount).toBe(27);
    expect(s.email).toBe("x@y.com");
    expect(s.tracking).toEqual({ utm_source: "FB", utm_id: "99" });
  });
  it("maps $27/$47/$77/$100 to 20/40/60/80 prayers", () => {
    expect(productForOffer({ price: 2700, type: "principal" })).toEqual({ kind: "tier", count: 60 });
    expect(productForOffer({ price: 4700, type: "principal" })).toEqual({ kind: "tier", count: 120 });
    expect(productForOffer({ price: 7700, type: "principal" })).toEqual({ kind: "tier", count: 180 });
    expect(productForOffer({ price: 10000, type: "principal" })).toEqual({ kind: "tier", count: 240 });
  });
  it("maps upsells by role", () => {
    expect(productForOffer({ price: 9700, type: "up_sell" })).toEqual({ kind: "upsell", key: "activation" });
    expect(productForOffer({ price: 4700, type: "down_sell" })).toEqual({ kind: "upsell", key: "activationDiscount" });
  });
});

describe("mundpay product names", () => {
  it.each([
    ["Seed of Faith", 60],
    ["Roots of Faith", 120],
    ["Harvest of Faith", 180],
    ["Legacy of Faith", 240],
  ] as const)("maps the exact name %s only when the price is missing or zero", (name, count) => {
    expect(productForOffer({ name })).toEqual({ kind: "tier", count });
    expect(productForOffer({ name: `  ${name.toUpperCase()}  `, price: 0 })).toEqual({ kind: "tier", count });
    expect(productForOffer({ name, price: "0" })).toEqual({ kind: "tier", count });
    expect(productForOffer({ name, price: 7700 })).toEqual({ kind: "tier", count: 180 });
    expect(productForOffer({ name, price: 3700 })).toEqual({ kind: "upsell", key: "journey" });
    expect(productForOffer({ name, price: 2800 })).toBeNull();
  });
  it("keeps existing named-count matching for a non-exact kit name without a price", () => {
    expect(productForOffer({ name: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)" })).toEqual({ kind: "tier", count: 60 });
    expect(productForOffer({ name: "Seed of Faith — Essential Blessing Kit" })).toBeNull();
  });
  it("identifies the Sanctuary lifetime pass by name before price", () => {
    expect(productForOffer({ name: "Sanctuary VIP Lifetime Pass", price: 3700, type: "principal" })).toEqual({ kind: "upsell", key: "journey" });
    expect(productForOffer({ name: "Faith Daily Sanctuary", price: 4700, type: "principal" })).toEqual({ kind: "upsell", key: "journey" });
  });
  it("recognizes the $37 pass when Mundpay omits its name", async () => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({ offers: [], amount: 37 })).toEqual([{ kind: "upsell", key: "journey" }]);
  });
  it("tells the three $47 products apart by name", () => {
    expect(productForOffer({ price: 4700, type: "principal", name: "Seed of Faith — 120 Sacred Prayers" })).toEqual({ kind: "tier", count: 120 });
    expect(productForOffer({ price: 4700, type: "principal", name: "90-Day Faith Activation Plan 50%" })).toEqual({ kind: "upsell", key: "activationDiscount" });
    expect(productForOffer({ price: 4700, type: "principal", name: "The 7 Holy Seals — Family Prayer Study)" })).toEqual({ kind: "upsell", key: "protection" });
  });
  it("maps the $97 plan by name", () => {
    expect(productForOffer({ price: 9700, type: "principal", name: "90-Day Faith Activation Plan" })).toEqual({ kind: "upsell", key: "activation" });
  });
  it("delivers every product in an order with bumps", async () => {
    const { productsForSale } = await import("./mundpay");
    const items = productsForSale([
      { price: 7700, type: "principal", name: "Seed of Faith — 180 Sacred Prayers" },
      { price: 4700, type: "order_bump", name: "The 7 Holy Seals — Family Prayer Study" },
    ]);
    expect(items).toEqual([{ kind: "tier", count: 180 }, { kind: "upsell", key: "protection" }]);
  });
});

describe("paid order safety net", () => {
  it("accepts every paid status variant", async () => {
    const { isPaidStatus } = await import("./mundpay");
    for (const s of ["paid", "approved", "completed", "authorized", "succeeded"]) expect(isPaidStatus(s)).toBe(true);
    for (const s of ["refunded", "chargeback", "pending"]) expect(isPaidStatus(s)).toBe(false);
  });
  it("reads $77 whether sent as 77 or 7700", async () => {
    const { toUsd } = await import("./mundpay");
    expect(toUsd(77)).toBe(77);
    expect(toUsd("7700")).toBe(77);
  });
  it("falls back to the order total when no offer is recognised", async () => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({ offers: [{ name: "Unknown" }], amount: 77 })).toEqual([{ kind: "tier", count: 180 }]);
  });
  it.each([
    [27, 60],
    [47, 120],
    [77, 180],
    [100, 240],
  ] as const)("falls back to the $%s kit when offers are empty", async (amount, count) => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({ offers: [], amount })).toEqual([{ kind: "tier", count }]);
  });
  it.each([
    [44, 60],
    [64, 120],
    [94, 180],
    [117, 240],
  ] as const)("falls back to the $%s kit plus Psalm 91 when offers are empty", async (amount, count) => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({ offers: [], amount })).toEqual([{ kind: "tier", count }, { kind: "bump", key: "psalm91" }]);
    expect(productsForPaidSale({ offers: [{ name: "Unknown" }], amount })).toEqual([{ kind: "tier", count }, { kind: "bump", key: "psalm91" }]);
  });
  it.each([
    [44, 60, "Seed of Faith — 60 Sacred Prayers"],
    [64, 120, "Roots of Faith — 120 Sacred Prayers"],
    [94, 180, "Harvest of Faith — 180 Sacred Prayers"],
    [117, 240, "Legacy of Faith — 240 Sacred Prayers"],
  ] as const)("keeps both products for a $%s combo when offers are populated", async (amount, count, name) => {
    const { productsForPaidSale } = await import("./mundpay");
    const offers = [
      { name, price: (amount - 17) * 100, type: "principal" },
      { name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "offer_bump" },
    ];
    expect(productsForPaidSale({ offers, amount })).toEqual([{ kind: "tier", count }, { kind: "bump", key: "psalm91" }]);
  });
  it("adds the missing kit when a combo total only named the Psalm 91 bump", async () => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({
      offers: [{ name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "offer_bump" }],
      amount: 117,
    })).toEqual([{ kind: "tier", count: 240 }, { kind: "bump", key: "psalm91" }]);
  });
  it.each([
    [39, 60],
    [59, 120],
    [89, 180],
    [112, 240],
  ] as const)("falls back to the $%s kit plus Family Blessing when offers are empty", async (amount, count) => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({ offers: [], amount })).toEqual([{ kind: "tier", count }, { kind: "bump", key: "familyBlessing" }]);
    expect(productsForPaidSale({ offers: [{ name: "Unknown" }], amount })).toEqual([{ kind: "tier", count }, { kind: "bump", key: "familyBlessing" }]);
  });
  it.each([
    [39, 60, "Seed of Faith — 60 Sacred Prayers"],
    [59, 120, "Roots of Faith — 120 Sacred Prayers"],
    [89, 180, "Harvest of Faith — 180 Sacred Prayers"],
    [112, 240, "Legacy of Faith — 240 Sacred Prayers"],
  ] as const)("keeps both products for a $%s Family Blessing combo when offers are populated", async (amount, count, name) => {
    const { productsForPaidSale } = await import("./mundpay");
    const offers = [
      { name, price: (amount - 12) * 100, type: "principal" },
      { name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "offer_bump" },
    ];
    expect(productsForPaidSale({ offers, amount })).toEqual([{ kind: "tier", count }, { kind: "bump", key: "familyBlessing" }]);
  });
  it("adds the missing kit when a combo total only named the Family Blessing bump", async () => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({
      offers: [{ name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "offer_bump" }],
      amount: 112,
    })).toEqual([{ kind: "tier", count: 240 }, { kind: "bump", key: "familyBlessing" }]);
  });
  it.each([
    [56, 60],
    [76, 120],
    [106, 180],
    [129, 240],
  ] as const)("falls back to the $%s kit plus both bumps when offers are empty", async (amount, count) => {
    const { productsForPaidSale } = await import("./mundpay");
    const both = [{ kind: "tier", count }, { kind: "bump", key: "psalm91" }, { kind: "bump", key: "familyBlessing" }];
    expect(productsForPaidSale({ offers: [], amount })).toEqual(both);
    expect(productsForPaidSale({ offers: [{ name: "Unknown" }], amount })).toEqual(both);
  });
  it.each([
    [56, 60, "Seed of Faith — 60 Sacred Prayers"],
    [76, 120, "Roots of Faith — 120 Sacred Prayers"],
    [106, 180, "Harvest of Faith — 180 Sacred Prayers"],
    [129, 240, "Legacy of Faith — 240 Sacred Prayers"],
  ] as const)("keeps the kit and both bumps for a $%s combo when offers are populated", async (amount, count, name) => {
    const { productsForPaidSale } = await import("./mundpay");
    const offers = [
      { name, price: (amount - 29) * 100, type: "principal" },
      { name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "offer_bump" },
      { name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "offer_bump" },
    ];
    expect(productsForPaidSale({ offers, amount })).toEqual([
      { kind: "tier", count },
      { kind: "bump", key: "psalm91" },
      { kind: "bump", key: "familyBlessing" },
    ]);
  });
  it("adds the missing kit when a double-bump total only named the two bumps", async () => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({
      offers: [
        { name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "offer_bump" },
        { name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "offer_bump" },
      ],
      amount: 129,
    })).toEqual([{ kind: "tier", count: 240 }, { kind: "bump", key: "psalm91" }, { kind: "bump", key: "familyBlessing" }]);
  });
  it("falls back to the standalone $12 Family Blessing bump when offers are empty", async () => {
    const { productsForPaidSale } = await import("./mundpay");
    expect(productsForPaidSale({ offers: [], amount: 12 })).toEqual([{ kind: "bump", key: "familyBlessing" }]);
    expect(productsForPaidSale({ offers: [{ name: "Unknown" }], amount: 12 })).toEqual([{ kind: "bump", key: "familyBlessing" }]);
  });
});

describe("Mundpay line items besides offers", () => {
  it("reads the main product and bump from items when offers is empty", () => {
    const sale = parseMundpaySale({
      id: "combo-items", status: "paid", amount: 11700, currency: "USD",
      customer: { email: "buyer@example.test", name: "Buyer" },
      offers: [],
      items: [
        { name: "Legacy of Faith — 240 Sacred Prayers", price: 10000, type: "principal" },
        { title: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", amount: 1700, type: "offer_bump" },
      ],
    });
    expect(sale.offers).toHaveLength(2);
    expect(sale.amount).toBe(117);
  });
  it.each(["products", "order_bumps", "bumps"] as const)("reads line items from %s", (key) => {
    const sale = parseMundpaySale({
      id: "alt-items", status: "paid", amount: 4400,
      customer: { email: "buyer@example.test" },
      [key]: [{ name: "Seed of Faith", price: 2700 }, { name: "Psalm 91 Divine Shield", price: 1700 }],
    });
    expect(sale.offers.map((offer) => offer.name)).toEqual(["Seed of Faith", "Psalm 91 Divine Shield"]);
  });
  it("reads a cart wrapper and a nested product object", () => {
    const sale = parseMundpaySale({
      id: "cart-plan", status: "paid", amount: 2700,
      customer: { email: "buyer@example.test" },
      cart: { items: [{ product: { name: "Seed of Faith", price: 2700 }, type: "principal" }] },
      plan: { name: "Seed of Faith", price: 2700 },
    });
    expect(sale.offers.some((offer) => offer.name === "Seed of Faith")).toBe(true);
  });
});

describe("enlarged prayer kits", () => {
  it.each([[2700, 60], [4700, 120], [7700, 180], [10000, 240]] as const)("a kit sold for %i cents delivers %i prayers", (price, count) => {
    expect(productForOffer({ price, type: "principal", name: `Seed of Faith — ${count} Sacred Prayers` })).toEqual({ kind: "tier", count });
  });
  it.each([[2700, 20, 60], [4700, 40, 120], [7700, 60, 180], [10000, 80, 240]] as const)(
    "a %i-cent order still named \"%i Sacred Prayers\" in Mundpay gets the %i-prayer guide",
    (price, oldCount, count) => {
      expect(productForOffer({ price, type: "principal", name: `Seed of Faith — ${oldCount} Sacred Prayers` })).toEqual({ kind: "tier", count });
    },
  );
});

describe("Meta event type by name and role, never by price alone", () => {
  const eventFor = async (offers: MundpayOffer[], amount: number) => {
    const { metaEventForProducts, productsForPaidSale } = await import("./mundpay");
    return metaEventForProducts(productsForPaidSale({ offers, amount }), offers);
  };
  it("sends Purchase for the $47 Roots kit", async () => {
    expect(await eventFor([{ name: "Roots of Faith", price: 4700, type: "principal" }], 47)).toBe("Purchase");
    expect(await eventFor([{ name: "Roots of Faith — 120 Sacred Prayers", price: 4700 }], 47)).toBe("Purchase");
  });
  it("sends UpsellPurchase for the $47 downsell named 90-Day Faith Activation", async () => {
    expect(await eventFor([{ name: "90-Day Faith Activation", price: 4700, type: "down_sell" }], 47)).toBe("UpsellPurchase");
  });
  it("sends UpsellPurchase for an unnamed up_sell at a kit price", async () => {
    expect(await eventFor([{ name: null as unknown as string, type: "up_sell", price: 4700 }], 47)).toBe("UpsellPurchase");
    expect(await eventFor([{ type: "up_sell", price: 2700 }], 27)).toBe("UpsellPurchase");
  });
  it("sends UpsellPurchase when only the order total picked a kit for an upsell", async () => {
    expect(await eventFor([{ name: "Members Protection Upgrade", price: 4600 }], 47)).toBe("UpsellPurchase");
    expect(await eventFor([{ name: "Special Offer", price: 4600, type: "down_sell" }], 47)).toBe("UpsellPurchase");
  });
  it("sends Purchase for Seed of Faith bought with the Psalm 91 bump", async () => {
    const bump = { name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "order_bump" };
    expect(await eventFor([bump, { name: "Seed of Faith — 60 Sacred Prayers", price: 2700, type: "principal" }], 44)).toBe("Purchase");
    expect(await eventFor([{ name: "Seed of Faith", price: 2700, type: "principal" }, bump], 44)).toBe("Purchase");
    // An unnamed kit keeps its Purchase: the bump's name never marks the order as an upsell.
    expect(await eventFor([{ price: 2700, type: "principal" }, { ...bump, name: "Psalm 91 Protection Prayer Pack" }], 44)).toBe("Purchase");
  });
  it("sends Purchase for Seed of Faith bought with the Family Blessing bump", async () => {
    const bump = { name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "order_bump" };
    expect(await eventFor([bump, { name: "Seed of Faith — 60 Sacred Prayers", price: 2700, type: "principal" }], 39)).toBe("Purchase");
    expect(await eventFor([{ name: "Seed of Faith", price: 2700, type: "principal" }, bump], 39)).toBe("Purchase");
  });
  it("sends Purchase for a kit bought with both order bumps", async () => {
    expect(await eventFor([
      { name: "Legacy of Faith — 240 Sacred Prayers", price: 10000, type: "principal" },
      { name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "order_bump" },
      { name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "order_bump" },
    ], 129)).toBe("Purchase");
  });
  it("sends UpsellPurchase when the Family Blessing bump is bought alone", async () => {
    expect(await eventFor([{ name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "order_bump" }], 12)).toBe("UpsellPurchase");
    expect(await eventFor([], 12)).toBe("UpsellPurchase");
  });
  it("keeps an order with nothing recognisable as a Purchase", async () => {
    expect(await eventFor([{ name: "Unknown", price: 1334 }], 13.34)).toBe("Purchase");
  });
  it("maps a product named Journey to the journey upsell, whatever its price", () => {
    expect(productForOffer({ name: "Faith Journey Pass", price: 4700 })).toEqual({ kind: "upsell", key: "journey" });
    expect(productForOffer({ name: "Faith Journey", price: 2700, type: "principal" })).toEqual({ kind: "upsell", key: "journey" });
  });
});
