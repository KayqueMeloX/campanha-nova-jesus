import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { FAMILY_BLESSING_AUDIOS, ORDER_BUMPS, PSALM91_AUDIOS, bumpForName } from "./order-bumps";
import { productForOffer, productsForSale } from "./mundpay";
import { deliveryFilesFor, deliveryLinksFor, productLabel } from "./mundpay-delivery";
import { recoveryCheckout } from "./mundpay-recovery";

const BUMP = { kind: "bump", key: "psalm91" } as const;
const NAME = "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack";
const FAMILY = { kind: "bump", key: "familyBlessing" } as const;
const FAMILY_NAME = "Family & Loved Ones Blessing & Protection Prayer Pack";

describe("Psalm 91 order bump ($17)", () => {
  it("is identified by its Mundpay name, whatever role Mundpay gives it", () => {
    expect(ORDER_BUMPS.psalm91.name).toBe(NAME);
    expect(ORDER_BUMPS.psalm91.usd).toBe(17);
    for (const type of ["order_bump", "principal", "up_sell"]) expect(productForOffer({ name: NAME, price: 1700, type })).toEqual(BUMP);
  });
  it("is never taken for another product because of words in its name", () => {
    expect(productForOffer({ name: "Psalm 91 Divine Shield — Protection & Activation", price: 1700, type: "order_bump" })).toEqual(BUMP);
  });
  it("is recognised by its $17 price when Mundpay sends no name", () => {
    expect(productForOffer({ price: 1700, type: "order_bump" })).toEqual(BUMP);
  });
  it("is delivered together with the kit bought in the same order", () => {
    const products = productsForSale([
      { name: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)", price: 2700, type: "principal" },
      { name: NAME, price: 1700, type: "order_bump" },
    ]);
    expect(products).toEqual([{ kind: "tier", count: 60 }, BUMP]);
    const files = deliveryFilesFor(products);
    expect(files.filter((f) => !f.bonus).map((f) => f.title)).toEqual(["Your 60 Sacred Prayers", NAME]);
    expect(files.map((f) => f.pdf)).toContain("Psalm-91-Divine-Shield-Prayer-Pack.pdf");
    const pages = deliveryLinksFor(products, "Laura").map((l) => l.path);
    expect(pages).toContain("/psalm-91-audios");
    expect(pages).toContain("/my-script?name=Laura");
  });
  it("does not add kit bonuses when it is the only product", () => {
    expect(deliveryFilesFor([BUMP])).toEqual([{ title: NAME, pdf: "Psalm-91-Divine-Shield-Prayer-Pack.pdf", bonus: false }]);
    expect(deliveryLinksFor([BUMP])).toEqual([{ title: "Psalm 91 Audio Companion", path: "/psalm-91-audios" }]);
    expect(productLabel(BUMP)).toBe(NAME);
  });
  it.each([
    [60, "Seed of Faith"],
    [120, "Roots of Faith"],
    [180, "Harvest of Faith"],
    [240, "Legacy of Faith"],
  ] as const)("labels the %s-prayer kit as %s", (count, label) => {
    expect(productLabel({ kind: "tier", count })).toBe(label);
  });
  it("has no recovery checkout of its own", () => {
    expect(recoveryCheckout({ orderId: "o", status: "refused", email: "a@b.test", name: "A", phone: "", amount: 17, currency: "USD", offers: [{ name: NAME, price: 1700, type: "order_bump" }], tracking: {} })).toBeNull();
  });
  it("ships the guide and the three audios it promises", () => {
    expect(existsSync(`public/media/ebooks/${ORDER_BUMPS.psalm91.pdf}`)).toBe(true);
    expect(PSALM91_AUDIOS).toHaveLength(3);
    for (const a of PSALM91_AUDIOS) expect(existsSync(`public/media/audio/${a.file}`)).toBe(true);
  });
});

describe("Family Blessing order bump ($12)", () => {
  it("is identified by its Mundpay name, whatever role Mundpay gives it", () => {
    expect(ORDER_BUMPS.familyBlessing.name).toBe(FAMILY_NAME);
    expect(ORDER_BUMPS.familyBlessing.usd).toBe(12);
    for (const type of ["order_bump", "principal", "up_sell"]) expect(productForOffer({ name: FAMILY_NAME, price: 1200, type })).toEqual(FAMILY);
  });
  it("is never taken for another product because of words in its name", () => {
    expect(productForOffer({ name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "order_bump" })).toEqual(FAMILY);
    expect(productForOffer({ name: "Loved Ones Blessing Audio Pack", price: 1200 })).toEqual(FAMILY);
  });
  it("does not match kit family guides that only share the word family", () => {
    expect(bumpForName("Family Reflection Guide")).toBeUndefined();
    expect(bumpForName("Family Devotional Collection")).toBeUndefined();
    expect(bumpForName("The 7 Holy Seals — Family Prayer Study")).toBeUndefined();
    expect(productForOffer({ name: "Family Reflection Guide", price: 7700, type: "principal" })).toEqual({ kind: "tier", count: 180 });
  });
  it("is recognised by its $12 price when Mundpay sends no name", () => {
    expect(productForOffer({ price: 1200, type: "order_bump" })).toEqual(FAMILY);
  });
  it("is delivered together with the kit bought in the same order", () => {
    const products = productsForSale([
      { name: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)", price: 2700, type: "principal" },
      { name: FAMILY_NAME, price: 1200, type: "order_bump" },
    ]);
    expect(products).toEqual([{ kind: "tier", count: 60 }, FAMILY]);
    const files = deliveryFilesFor(products);
    expect(files.filter((f) => !f.bonus).map((f) => f.title)).toEqual(["Your 60 Sacred Prayers", FAMILY_NAME]);
    expect(files.map((f) => f.pdf)).toContain("Family-Loved-Ones-Blessing-Prayer-Pack.pdf");
    const pages = deliveryLinksFor(products, "Laura").map((l) => l.path);
    expect(pages).toContain("/family-blessing-audios");
    expect(pages).toContain("/my-script?name=Laura");
  });
  it("is delivered together with the Psalm 91 bump when both are bought", () => {
    const products = productsForSale([
      { name: "Legacy of Faith — 240 Sacred Prayers", price: 10000, type: "principal" },
      { name: NAME, price: 1700, type: "order_bump" },
      { name: FAMILY_NAME, price: 1200, type: "order_bump" },
    ]);
    expect(products).toEqual([{ kind: "tier", count: 240 }, BUMP, FAMILY]);
    const files = deliveryFilesFor(products);
    expect(files.map((f) => f.pdf)).toContain("Psalm-91-Divine-Shield-Prayer-Pack.pdf");
    expect(files.map((f) => f.pdf)).toContain("Family-Loved-Ones-Blessing-Prayer-Pack.pdf");
    const pages = deliveryLinksFor(products, "Laura").map((l) => l.path);
    expect(pages).toContain("/psalm-91-audios");
    expect(pages).toContain("/family-blessing-audios");
  });
  it("does not add kit bonuses when it is the only product", () => {
    expect(deliveryFilesFor([FAMILY])).toEqual([{ title: FAMILY_NAME, pdf: "Family-Loved-Ones-Blessing-Prayer-Pack.pdf", bonus: false }]);
    expect(deliveryLinksFor([FAMILY])).toEqual([{ title: "Family Blessing Audio Companion", path: "/family-blessing-audios" }]);
    expect(productLabel(FAMILY)).toBe(FAMILY_NAME);
  });
  it("has no recovery checkout of its own", () => {
    expect(recoveryCheckout({ orderId: "o", status: "refused", email: "a@b.test", name: "A", phone: "", amount: 12, currency: "USD", offers: [{ name: FAMILY_NAME, price: 1200, type: "order_bump" }], tracking: {} })).toBeNull();
  });
  it("ships the guide and the three audios it promises", () => {
    expect(existsSync(`public/media/ebooks/${ORDER_BUMPS.familyBlessing.pdf}`)).toBe(true);
    expect(FAMILY_BLESSING_AUDIOS).toHaveLength(3);
    expect(FAMILY_BLESSING_AUDIOS.map((a) => a.file)).toEqual([
      "family-blessing-children.mp3",
      "family-blessing-home-peace.mp3",
      "family-blessing-healing-protection.mp3",
    ]);
    for (const a of FAMILY_BLESSING_AUDIOS) expect(existsSync(`public/media/audio/${a.file}`)).toBe(true);
    expect(existsSync("public/media/family-blessing-cover.jpg")).toBe(true);
  });
});
