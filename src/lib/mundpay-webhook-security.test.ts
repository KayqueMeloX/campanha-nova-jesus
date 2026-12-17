import { describe, expect, it } from "vitest";
import { authorizeMundpayWebhook, describeZodIssues, mundpayWebhookSchema } from "./mundpay-webhook-security";

const testSecret = "test-only-mundpay-shared-token-00000001";
const endpoint = "https://example.test/api/public/mundpay-webhook";
const paidSale = {
  id: "01a20f28-5c62-7096-b0dc-ad271dfb3b93",
  amount: "2700", currency: "USD", status: "paid",
  customer: { email: "buyer@example.test", name: "Buyer" },
  offers: [{ id: "01a20f28-5c62-7096-b0dc-ad271dfb3b93", price: 2700, type: "principal" }],
  tracking: { utm_campaign: "validation", utm_content: "creative-123", src: null },
};

describe("Mundpay webhook security", () => {
  it("accepts the shared token without a Mundpay API key", async () => {
    const request = new Request(`${endpoint}?token=${testSecret}`, { method: "POST" });
    expect(await authorizeMundpayWebhook(request, testSecret)).toBeNull();
  });
  it("rejects missing credentials before processing a purchase", async () => {
    expect((await authorizeMundpayWebhook(new Request(endpoint), testSecret))?.status).toBe(401);
  });
  it("rejects a forged token", async () => {
    expect((await authorizeMundpayWebhook(new Request(`${endpoint}?token=forged`), testSecret))?.status).toBe(401);
  });
  it("does not enable unauthenticated purchases when no secret is saved", async () => {
    expect(await authorizeMundpayWebhook(new Request(endpoint), undefined)).toBeNull();
  });
  it("accepts the documented paid payload and preserves campaign attribution", () => {
    const result = mundpayWebhookSchema.safeParse(paidSale);
    expect(result.success).toBe(true);
    if (!result.success || !("tracking" in result.data)) throw new Error("Expected flat sale");
    expect(result.data.tracking?.["utm_content"]).toBe("creative-123");
  });
  it("accepts the supported envelope", () => {
    expect(mundpayWebhookSchema.safeParse({ data: paidSale }).success).toBe(true);
  });
  it("accepts a purchase whose customer email cannot be used for delivery", () => {
    const result = mundpayWebhookSchema.safeParse({ ...paidSale, customer: { email: "invalid", phone: 5511999999999 } });
    expect(result.success).toBe(true);
  });
  it("accepts a bumped order with numeric tracking and offer fields", () => {
    const result = mundpayWebhookSchema.safeParse({
      ...paidSale,
      customer: { email: "buyer@example.test", name: "Buyer", phone: 5511999999999 },
      offers: [
        { name: "Seed of Faith — 60 Sacred Prayers", price: 2700, type: "principal", sku: 1001 },
        { id: 55, name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "order_bump", sku: 2002 },
      ],
      tracking: { utm_campaign: "camp", utm_content: "creative", utm_id: 123456789, nested: { drop: true } },
    });
    expect(result.success).toBe(true);
    if (!result.success || !("tracking" in result.data)) throw new Error("Expected flat sale");
    expect(result.data.tracking?.["utm_id"]).toBe("123456789");
    expect(result.data.tracking?.["nested"]).toBeUndefined();
    expect(result.data.offers[1]?.sku).toBe("2002");
    expect(result.data.customer.phone).toBe("5511999999999");
  });
  it("turns a missing offer list into an empty one", () => {
    const result = mundpayWebhookSchema.safeParse({ ...paidSale, offers: null });
    expect(result.success).toBe(true);
    if (!result.success || !("offers" in result.data)) throw new Error("Expected flat sale");
    expect(result.data.offers).toEqual([]);
  });
  it("names the failing field in every union branch without the payload values", () => {
    const result = mundpayWebhookSchema.safeParse({ id: "order-1", status: "paid", customer: "not-an-object" });
    expect(result.success).toBe(false);
    if (result.success) return;
    const logged = JSON.stringify(describeZodIssues(result.error));
    expect(logged).toContain("unionErrors");
    expect(logged).toContain("customer");
    expect(logged).not.toContain("not-an-object");
  });
  it("rejects a negative amount", () => {
    expect(mundpayWebhookSchema.safeParse({ ...paidSale, amount: -2700 }).success).toBe(false);
  });
});