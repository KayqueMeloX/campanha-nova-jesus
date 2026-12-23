import { describe, expect, it } from "vitest";
import {
  isKashPayPaidEvent,
  parseKashPayOrder,
  productForKashPayOffer,
  signKashPayBody,
  verifyKashPaySignature,
} from "./kashpay-webhook";

const SECRET = "kashpay_test_secret_for_unit_tests_only";

describe("KashPay webhook signature", () => {
  it("accepts a matching sha256 HMAC and rejects a missing or altered one", async () => {
    const body = '{"event":"order.paid"}';
    const signature = await signKashPayBody(body, SECRET);
    expect(await verifyKashPaySignature(body, signature, SECRET)).toBe(true);
    expect(await verifyKashPaySignature(body, null, SECRET)).toBe(false);
    expect(await verifyKashPaySignature(body, "sha256=00", SECRET)).toBe(false);
    expect(await verifyKashPaySignature('{"event":"order.paid","x":1}', signature, SECRET)).toBe(
      false,
    );
  });
});

describe("KashPay product mapping", () => {
  it("maps each front kit by name and amount", () => {
    expect(
      productForKashPayOffer(
        "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)",
        27,
      ),
    ).toEqual({ kind: "tier", count: 60 });
    expect(
      productForKashPayOffer(
        "Roots of Faith — Family & Provision Kit (120 Sacred Prayers + Bonus)",
        47,
      ),
    ).toEqual({ kind: "tier", count: 120 });
    expect(
      productForKashPayOffer("Harvest of Faith — Restoration Kit (180 Sacred Prayers + Bonus)", 77),
    ).toEqual({ kind: "tier", count: 180 });
    expect(
      productForKashPayOffer(
        "Legacy of Faith — Complete Kingdom Kit (240 Sacred Prayers + Bonus)",
        100,
      ),
    ).toEqual({ kind: "tier", count: 240 });
  });

  it("keeps the three $47 offers apart by name", () => {
    expect(
      productForKashPayOffer(
        "Roots of Faith — Family & Provision Kit (120 Sacred Prayers + Bonus)",
        47,
      ),
    ).toEqual({
      kind: "tier",
      count: 120,
    });
    expect(
      productForKashPayOffer("90-Day Faith & Abundance Activation Plan — 50% Discount", 47),
    ).toEqual({
      kind: "upsell",
      key: "activationDiscount",
    });
    expect(productForKashPayOffer("7 Holy Seals", 47)).toEqual({
      kind: "upsell",
      key: "protection",
    });
  });

  it("maps the $97 activation plan and the $37 Sanctuary pass", () => {
    expect(productForKashPayOffer("90-Day Faith & Abundance Activation Plan", 97)).toEqual({
      kind: "upsell",
      key: "activation",
    });
    expect(productForKashPayOffer("Sanctuary VIP Lifetime Pass", 37)).toEqual({
      kind: "upsell",
      key: "journey",
    });
  });

  it("maps each order bump by name before other products", () => {
    expect(
      productForKashPayOffer("Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", 17),
    ).toEqual({ kind: "bump", key: "psalm91" });
    expect(
      productForKashPayOffer("Family & Loved Ones Blessing & Protection Prayer Pack", 12),
    ).toEqual({ kind: "bump", key: "familyBlessing" });
    expect(productForKashPayOffer("7 Holy Seals", 47)).toEqual({
      kind: "upsell",
      key: "protection",
    });
    expect(
      productForKashPayOffer(
        "Roots of Faith — Family & Provision Kit (120 Sacred Prayers + Bonus)",
        47,
      ),
    ).toEqual({ kind: "tier", count: 120 });
  });

  it("maps an unnamed $17 or $12 offer to the bump, and does not treat those prices as kits", () => {
    expect(productForKashPayOffer("", 17)).toEqual({ kind: "bump", key: "psalm91" });
    expect(productForKashPayOffer("", 12)).toEqual({ kind: "bump", key: "familyBlessing" });
    expect(productForKashPayOffer("Unknown extra", 17)).toBeNull();
    expect(productForKashPayOffer("", 47)).toEqual({ kind: "tier", count: 120 });
  });

  it("reads a kit and both bumps from one paid order, including a separate KashPay bump event", () => {
    const together = parseKashPayOrder({
      event: "order.paid",
      data: {
        id: "order-kit-bumps",
        amount: 5600,
        currency: "USD",
        status: "paid",
        offers: [
          {
            name: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)",
            price: 2700,
            type: "main",
          },
          {
            name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
            price: 1700,
            type: "order_bump",
          },
          { price: 1200, type: "order_bump" },
        ],
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    });
    expect(together.amount).toBe(56);
    expect(together.products).toEqual([
      { kind: "tier", count: 60 },
      { kind: "bump", key: "psalm91" },
      { kind: "bump", key: "familyBlessing" },
    ]);

    const separateBump = parseKashPayOrder({
      event: "order.paid",
      data: {
        id: "order-bump-1",
        parent_order_id: "order-kit-bumps",
        amount: 1700,
        currency: "USD",
        status: "paid",
        offers: [
          {
            name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
            price: 1700,
            type: "order_bump",
          },
        ],
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    });
    expect(separateBump.amount).toBe(17);
    expect(separateBump.products).toEqual([{ kind: "bump", key: "psalm91" }]);
  });

  it("restores the kit and bump when the paid total is the combo and offers are missing", () => {
    const order = parseKashPayOrder({
      event: "order.paid",
      data: { id: "combo-44", amount: 4400, currency: "USD", status: "paid", offers: [] },
    });
    expect(order.products).toEqual([
      { kind: "tier", count: 60 },
      { kind: "bump", key: "psalm91" },
    ]);
  });

  it("reads cents, buyer email and tracking from the documented payload", () => {
    const order = parseKashPayOrder({
      event: "order.paid",
      data: {
        id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        amount: 2700,
        currency: "USD",
        status: "paid",
        offers: [
          {
            name: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)",
            price: 2700,
          },
        ],
        customer: { email: "buyer@example.test", name: "Ann" },
        tracking: { utm_source: "facebook", utm_campaign: "faith" },
      },
    });
    expect(order.amount).toBe(27);
    expect(order.email).toBe("buyer@example.test");
    expect(order.products).toEqual([{ kind: "tier", count: 60 }]);
    expect(order.tracking["utm_campaign"]).toBe("faith");
    expect(isKashPayPaidEvent(order.event, order.status)).toBe(true);
  });
});
