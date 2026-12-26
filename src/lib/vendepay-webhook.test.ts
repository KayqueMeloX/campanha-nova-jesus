import { describe, expect, it } from "vitest";
import {
  authorizeVendePayWebhook,
  classifyVendePayEvent,
  isVendePayTestPayload,
  parseVendePayOrder,
  productForVendePayOffer,
  signVendePayBody,
  signVendePayTimestamped,
  VENDEPAY_CATALOG,
  vendepayUsd,
  verifyVendePaySignature,
} from "./vendepay-webhook";

const SECRET = "vendepay_test_secret_for_unit_tests_only";

describe("VendePay webhook signature", () => {
  it("accepts a matching sha256 HMAC with or without the prefix", async () => {
    const body = '{"event":"sale.approved"}';
    const signature = await signVendePayBody(body, SECRET);
    expect(await verifyVendePaySignature(body, signature, SECRET)).toBe(true);
    expect(await verifyVendePaySignature(body, signature.slice("sha256=".length), SECRET)).toBe(
      true,
    );
    expect(await verifyVendePaySignature(body, null, SECRET)).toBe(false);
    expect(await verifyVendePaySignature(body, "sha256=00", SECRET)).toBe(false);
    expect(
      await verifyVendePaySignature('{"event":"sale.approved","x":1}', signature, SECRET),
    ).toBe(false);
  });

  it("accepts a timestamped t=,v1= signature and rejects a stale one", async () => {
    const body = '{"event":"sale.approved"}';
    const now = 1_800_000_000_000;
    const signature = await signVendePayTimestamped(body, SECRET, Math.floor(now / 1000));
    expect(await verifyVendePaySignature(body, signature, SECRET, now)).toBe(true);
    expect(await verifyVendePaySignature(body, signature, SECRET, now + 400_000)).toBe(false);
  });

  it("lets a matching query token authorise the request", async () => {
    const raw = '{"event":"sale.approved"}';
    const denied = await authorizeVendePayWebhook(
      new Request("https://example.test/api/public/vendepay-webhook?token=" + SECRET, {
        method: "POST",
        body: raw,
      }),
      raw,
      SECRET,
    );
    expect(denied).toBeNull();
    const rejected = await authorizeVendePayWebhook(
      new Request("https://example.test/api/public/vendepay-webhook", {
        method: "POST",
        body: raw,
      }),
      raw,
      SECRET,
    );
    expect(rejected?.status).toBe(401);
  });

  it("allows the request through when the secret is not configured", async () => {
    const raw = "{}";
    expect(
      await authorizeVendePayWebhook(
        new Request("https://example.test/api/public/vendepay-webhook", {
          method: "POST",
          body: raw,
        }),
        raw,
        undefined,
      ),
    ).toBeNull();
  });
});

describe("VendePay product mapping", () => {
  it("maps all 13 products by UUID or checkout code", () => {
    expect(VENDEPAY_CATALOG).toHaveLength(13);
    expect(productForVendePayOffer({ ids: ["673458ad-6650-4877-b402-090b5134fc03"] })).toEqual({
      kind: "tier",
      count: 60,
    });
    expect(productForVendePayOffer({ ids: ["cb636cae-96ed-4826-9e45-f2258428f441"] })).toEqual({
      kind: "tier",
      count: 120,
    });
    expect(productForVendePayOffer({ ids: ["6be228b9-3385-41f6-bc98-824bf36ecef8"] })).toEqual({
      kind: "tier",
      count: 180,
    });
    expect(productForVendePayOffer({ ids: ["c824cf36-733d-4141-9095-63610d1f81b9"] })).toEqual({
      kind: "tier",
      count: 240,
    });
    expect(productForVendePayOffer({ ids: ["d6fbe99f-1e91-49e0-b9fa-432a92a6b758"] })).toEqual({
      kind: "bump",
      key: "psalm91",
    });
    expect(productForVendePayOffer({ ids: ["d34d406d-6ef8-4297-9873-da34091b4471"] })).toEqual({
      kind: "bump",
      key: "familyBlessing",
    });
    expect(productForVendePayOffer({ ids: ["d5debc07-5947-4c5a-9edc-23d9a389669c"] })).toEqual({
      kind: "upsell",
      key: "activation",
    });
    expect(productForVendePayOffer({ ids: ["49b1463e-8b6c-43c4-8206-189cdba68ac8"] })).toEqual({
      kind: "upsell",
      key: "activationDiscount",
    });
    expect(productForVendePayOffer({ ids: ["50b2f87b-94ac-4910-8463-6fc615258a22"] })).toEqual({
      kind: "upsell",
      key: "journey",
    });
    expect(productForVendePayOffer({ ids: ["9e94d2ad-803f-4d5d-96d7-d031384e56e5"] })).toEqual({
      kind: "upsell",
      key: "protection",
    });
    expect(productForVendePayOffer({ ids: ["43d33fbe-ab76-499b-82da-5b23b0daf498"] })).toEqual({
      kind: "vip",
      key: "vip147",
    });
    expect(productForVendePayOffer({ ids: ["446cc8d6-a551-47f0-8009-1b75951ce64c"] })).toEqual({
      kind: "vip",
      key: "vip197",
    });
    expect(productForVendePayOffer({ ids: ["a313e399-c813-47c5-ac75-2c20ba72a612"] })).toEqual({
      kind: "vip",
      key: "vip297",
    });
  });

  it("keeps the three $47 offers apart by name and never by price alone", () => {
    expect(productForVendePayOffer({ name: "Roots of Faith", usd: 47 })).toEqual({
      kind: "tier",
      count: 120,
    });
    expect(
      productForVendePayOffer({
        name: "90-Day Faith & Abundance Activation Plan — Special Offer",
        usd: 47,
      }),
    ).toEqual({ kind: "upsell", key: "activationDiscount" });
    expect(
      productForVendePayOffer({ name: "The 7 Holy Seals — Family Prayer Study", usd: 47 }),
    ).toEqual({
      kind: "upsell",
      key: "protection",
    });
    expect(productForVendePayOffer({ usd: 47 })).toBeNull();
  });

  it("maps order bumps by name before kits and upsells", () => {
    expect(
      productForVendePayOffer({
        name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
        usd: 17,
      }),
    ).toEqual({ kind: "bump", key: "psalm91" });
    expect(
      productForVendePayOffer({
        name: "Family & Loved Ones Blessing & Protection Prayer Pack",
        usd: 12,
      }),
    ).toEqual({ kind: "bump", key: "familyBlessing" });
  });
});

describe("VendePay payload parsing", () => {
  it("reads a nested sale.approved kit in cents with camelCase tracking", () => {
    const order = parseVendePayOrder({
      event: "sale.approved",
      livemode: true,
      data: {
        transactionId: "txn-seed-1",
        status: "approved",
        currency: "USD",
        amount: 2700,
        amountUsd: 2700,
        productId: "673458ad-6650-4877-b402-090b5134fc03",
        productName: "Seed of Faith",
        customer: { email: "buyer@example.test", name: "Ann" },
        utmSource: "facebook",
        utmCampaign: "faith",
        src: "utmify-src",
      },
    });
    expect(order.kind).toBe("paid");
    expect(order.id).toBe("txn-seed-1");
    expect(order.amount).toBe(27);
    expect(order.email).toBe("buyer@example.test");
    expect(order.products).toEqual([{ kind: "tier", count: 60 }]);
    expect(order.tracking["utm_campaign"]).toBe("faith");
    expect(order.tracking["src"]).toBe("utmify-src");
  });

  it("reads a kit and both bumps from one sale without duplicating a bump", () => {
    const order = parseVendePayOrder({
      event: "venda aprovada",
      data: {
        id: "txn-kit-bumps",
        status: "paid",
        amount: 56,
        currency: "USD",
        items: [
          {
            type: "main",
            productId: "673458ad-6650-4877-b402-090b5134fc03",
            name: "Seed of Faith",
            amount: 27,
          },
          {
            type: "order_bump",
            product_id: "d6fbe99f-1e91-49e0-b9fa-432a92a6b758",
            name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
            amount: 17,
          },
          {
            type: "order_bump",
            checkout_id: "d34d406d-6ef8-4297-9873-da34091b4471",
            amount: 1200,
          },
          {
            type: "order_bump",
            name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
            amount: 17,
          },
        ],
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    });
    expect(order.amount).toBe(56);
    expect(order.products).toEqual([
      { kind: "tier", count: 60 },
      { kind: "bump", key: "psalm91" },
      { kind: "bump", key: "familyBlessing" },
    ]);
  });

  it("uses the catalog USD price when the sale arrives in BRL", () => {
    const order = parseVendePayOrder({
      event: "sale.approved",
      data: {
        transactionId: "txn-brl",
        status: "approved",
        currency: "BRL",
        amount: 14990,
        productId: "673458ad-6650-4877-b402-090b5134fc03",
        productName: "Seed of Faith",
        customer: { email: "buyer@example.test" },
      },
    });
    expect(order.amount).toBe(27);
    expect(order.currency).toBe("USD");
    expect(vendepayUsd(14990, "BRL", [{ kind: "tier", count: 60 }])).toBe(27);
  });

  it("classifies Portuguese and English statuses", () => {
    expect(classifyVendePayEvent("venda aprovada", "approved")).toBe("paid");
    expect(classifyVendePayEvent("sale.declined", "declined")).toBe("refused");
    expect(classifyVendePayEvent("venda recusada", "")).toBe("refused");
    expect(classifyVendePayEvent("sale.refunded", "refunded")).toBe("refunded");
    expect(classifyVendePayEvent("chargeback", "chargedback")).toBe("chargedback");
    expect(classifyVendePayEvent("pix_gerado", "pending")).toBe("waiting_payment");
    expect(classifyVendePayEvent("checkout_abandonado", "")).toBe("abandoned");
    expect(classifyVendePayEvent("webhook.test", "")).toBe("test");
  });

  it("treats a dashboard test ping as a test payload", () => {
    const body = {
      event: "webhook.test",
      livemode: false,
      data: { message: "This is a test event.", webhookId: "wh_1" },
    };
    const order = parseVendePayOrder(body);
    expect(isVendePayTestPayload(body, order)).toBe(true);
    expect(isVendePayTestPayload({}, parseVendePayOrder({}))).toBe(true);
  });
});
