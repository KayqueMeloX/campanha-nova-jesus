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
      productForKashPayOffer("Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)", 27),
    ).toEqual({ kind: "tier", count: 60 });
    expect(
      productForKashPayOffer("Roots of Faith — Family & Provision Kit (120 Sacred Prayers + Bonus)", 47),
    ).toEqual({ kind: "tier", count: 120 });
    expect(
      productForKashPayOffer("Harvest of Faith — Restoration Kit (180 Sacred Prayers + Bonus)", 77),
    ).toEqual({ kind: "tier", count: 180 });
    expect(
      productForKashPayOffer("Legacy of Faith — Complete Kingdom Kit (240 Sacred Prayers + Bonus)", 100),
    ).toEqual({ kind: "tier", count: 240 });
  });

  it("keeps the three $47 offers apart by name", () => {
    expect(productForKashPayOffer("Roots of Faith — Family & Provision Kit (120 Sacred Prayers + Bonus)", 47)).toEqual({
      kind: "tier",
      count: 120,
    });
    expect(productForKashPayOffer("90-Day Faith & Abundance Activation Plan — 50% Discount", 47)).toEqual({
      kind: "upsell",
      key: "activationDiscount",
    });
    expect(productForKashPayOffer("7 Holy Seals", 47)).toEqual({ kind: "upsell", key: "protection" });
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
