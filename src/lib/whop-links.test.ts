import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  checkoutLink,
  checkoutLinkForGateway,
  gatewayCopy,
  gatewayCopyFor,
} from "./checkout-links";
import {
  ACTIVE_GATEWAY,
  WHOP_COMPANY_ID,
  WHOP_PRODUCTS,
  WHOP_PRODUCT_BY_ID,
  prefersWhopUpsell,
  whopArrivalFromSearch,
  whopUpsellNextUrl,
} from "./whop-links";

const IDS = [
  "prod_gB4p8bUKTVf46",
  "prod_CWa3hU4ZyZzV6",
  "prod_NzoFu3XeZdRRP",
  "prod_wLLE1Vgdcwtug",
  "prod_5q4HJt3iVXAzY",
  "prod_LIfK8jjGAuTVU",
  "prod_dseEQUa4JJTJj",
  "prod_bVX9OYkaHJvH3",
];

describe("Whop catalog", () => {
  it("keeps Whop as the live gateway", () => {
    expect(ACTIVE_GATEWAY).toBe("whop");
    const live = [
      "27",
      "47",
      "77",
      "100",
      "activation",
      "activationDiscount",
      "journey",
      "protection",
    ];
    for (const key of live) {
      expect(checkoutLink(key)).toBe(checkoutLinkForGateway("whop", key));
      expect(checkoutLink(key)).toMatch(/^https:\/\/whop\.com\/checkout\/plan_/);
    }
    expect(new Set(live.map((key) => checkoutLink(key))).size).toBe(8);
    expect(gatewayCopy().payments).toBe("Payments are processed securely by Whop.");
    expect(gatewayCopy().billing).toBe("Payments are processed securely by Whop.");
    expect(gatewayCopy().chargedBy).toBe("Your payment was processed securely by Whop.");
    expect(gatewayCopy().checkoutTitle).toBe("Seed of Faith — Secure Whop Checkout");
    expect(gatewayCopy().checkoutDescription).toBe(
      "Continue to the secure Whop checkout for your Seed of Faith guide.",
    );
  });

  it("flips checkout links and processor lines together", () => {
    expect(checkoutLinkForGateway("whop", "27")).toBe(
      "https://whop.com/checkout/plan_DEt9VeGJo2lnE",
    );
    expect(checkoutLinkForGateway("whop", "47")).toBe(
      "https://whop.com/checkout/plan_QSznw7Pz2QRAa",
    );
    expect(checkoutLinkForGateway("whop", "77")).toBe(
      "https://whop.com/checkout/plan_MjjpxpUVJ6h2b",
    );
    expect(checkoutLinkForGateway("whop", "100")).toBe(
      "https://whop.com/checkout/plan_FUMCE8scKDHCb",
    );
    expect(checkoutLinkForGateway("whop", "activation")).not.toBe(
      checkoutLinkForGateway("whop", "activationDiscount"),
    );
    expect(checkoutLinkForGateway("whop", "protection")).not.toBe(
      checkoutLinkForGateway("whop", "journey"),
    );
    expect(checkoutLink("psalm91")).toBe("/support");
    expect(gatewayCopyFor("whop").payments).toBe("Payments are processed securely by Whop.");
    expect(gatewayCopyFor("whop").billing).toBe("Payments are processed securely by Whop.");
  });

  it("lists only the eight Prism products", () => {
    expect(WHOP_COMPANY_ID).toBe("biz_5GhGV74BsevTjX");
    expect(WHOP_PRODUCTS.map((product) => product.productId)).toEqual(IDS);
    expect(Object.keys(WHOP_PRODUCT_BY_ID)).toEqual(IDS);
    expect(new Set(WHOP_PRODUCTS.map((product) => product.checkoutUrl)).size).toBe(8);
    expect(WHOP_PRODUCTS.every((product) => product.usd !== 17)).toBe(true);
    expect(new Set(WHOP_PRODUCTS.map((product) => product.role))).toEqual(
      new Set(["tier", "upsell"]),
    );
    const prayers = Object.fromEntries(
      WHOP_PRODUCTS.filter((product) => product.role === "tier").map((product) => [
        product.key,
        product.prayers,
      ]),
    );
    expect(prayers).toEqual({ "27": 60, "47": 120, "77": 180, "100": 240 });
  });

  it("keeps company, plan, product and checkout urls in this catalog only", () => {
    const plans = Object.fromEntries(WHOP_PRODUCTS.map((product) => [product.key, product.planId]));
    expect(plans).toEqual({
      "27": "plan_DEt9VeGJo2lnE",
      "47": "plan_QSznw7Pz2QRAa",
      "77": "plan_MjjpxpUVJ6h2b",
      "100": "plan_FUMCE8scKDHCb",
      activation: "plan_l68t61pIAioFQ",
      activationDiscount: "plan_SwL8e0ihJkiOf",
      journey: "plan_PGicyV2nWFksm",
      protection: "plan_1RohMsPcKugxg",
    });
    const catalog = readFileSync("src/lib/whop-links.ts", "utf8");
    expect(
      [...(catalog.match(/\bplan_(?!id\b)[A-Za-z0-9]+/g) ?? [])]
        .filter((id, index, all) => all.indexOf(id) === index)
        .sort(),
    ).toEqual(Object.values(plans).sort());
    expect(catalog).toContain(WHOP_COMPANY_ID);
    expect(catalog).not.toMatch(/\bch_[A-Za-z0-9]/);
    for (const file of [
      "src/lib/whop-embed.ts",
      "src/lib/whop-webhook.ts",
      "src/lib/whop-upsell.server.ts",
    ]) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/\bplan_(?!id\b)[A-Za-z0-9]/);
      expect(source).not.toMatch(/\bbiz_[A-Za-z0-9]/);
      expect(source).not.toMatch(/\bch_[A-Za-z0-9]/);
    }
  });

  it("uses Whop 1-click by default and leaves a Mundpay kit link alone", () => {
    expect(prefersWhopUpsell("")).toBe(true);
    expect(prefersWhopUpsell("?k=seed")).toBe(false);
    expect(prefersWhopUpsell("?k=roots&d=1")).toBe(false);
    expect(prefersWhopUpsell("?gateway=whop")).toBe(true);
    expect(prefersWhopUpsell("?payment_id=pay_abc123")).toBe(true);
    expect(prefersWhopUpsell("?k=seed&gateway=whop")).toBe(true);
    expect(prefersWhopUpsell("?receipt_id=pay_abc123&member_id=mber_abc")).toBe(true);
    expect(prefersWhopUpsell("?k=seed&payment=pay_abc123")).toBe(true);
    expect(prefersWhopUpsell("?k=seed&payment=not-a-whop-id")).toBe(false);
  });

  it("reads the payment id Whop appends to an embedded return", () => {
    expect(whopArrivalFromSearch("?payment=pay_abc123&status=succeeded").paymentId).toBe(
      "pay_abc123",
    );
    expect(whopArrivalFromSearch("?payment_id=pay_kept&payment=pay_other").paymentId).toBe(
      "pay_kept",
    );
  });

  it("continues the funnel after a 1-click charge", () => {
    expect(
      whopUpsellNextUrl("activation", {
        search: "?utm_source=FB",
        memberId: "mber_abc",
        email: "a@b.com",
      }),
    ).toBe("/faith-journey?gateway=whop&utm_source=FB&email=a%40b.com&member_id=mber_abc");
    expect(whopUpsellNextUrl("activationDiscount")).toContain("/faith-journey?");
    expect(whopUpsellNextUrl("journey")).toContain("/faith-protection?");
    const done = new URL(
      whopUpsellNextUrl("protection", { paymentId: "pay_new" }),
      "https://jesuscristoapp2.lovable.app",
    );
    expect(done.pathname).toBe("/faith-app");
    expect(done.searchParams.get("paid")).toBe("true");
    expect(done.searchParams.get("delivery")).toBe("1");
    expect(done.searchParams.get("payment_id")).toBe("pay_new");
  });

  it("shows the VendePay line on the static offer pages and keeps their buttons on the VendePay handoff", () => {
    for (const file of ["public/offer.html", "public/offer/index.html"]) {
      const html = readFileSync(file, "utf8");
      expect(html).toContain("Payments are processed securely by VendePay.");
      expect(html).not.toContain("Mundpay");
      expect(html).not.toContain("checkout.mundpay.com");
      expect(html).not.toContain("Payments are processed securely by Whop.");
      for (const tier of ["27", "47", "77", "100"]) {
        expect(html).toContain(`href="/checkout/${tier}?gateway=vendepay"`);
      }
    }
  });

  it("points static checkout copies at the eight Whop products", () => {
    const files = [
      "public/checkout.html",
      "public/checkout/index.html",
      "public/2/checkout.html",
      "public/pay.html",
      "public/pay/index.html",
      "public/2/pay.html",
    ];
    for (const file of files) {
      const html = readFileSync(file, "utf8");
      expect(html).toContain("Payments are processed securely by Whop.");
      expect(html).not.toContain("checkout.mundpay.com");
      for (const product of WHOP_PRODUCTS) {
        expect(html).toContain(product.checkoutUrl);
      }
      expect(html).toContain('STRIPE_LINKS[seed] || "/support"');
      expect(html).toContain('params.get("plan")');
      expect(html).toContain('seed: "27"');
      expect(html).toContain('roots: "47"');
      expect(html).toContain('harvest: "77"');
      expect(html).toContain('legacy: "100"');
      expect(html).toContain('"/checkout/" + seed');
    }
    expect(readFileSync("src/routes/api/public/mundpay-webhook.ts", "utf8")).toContain(
      'createFileRoute("/api/public/mundpay-webhook")',
    );
  });
});
