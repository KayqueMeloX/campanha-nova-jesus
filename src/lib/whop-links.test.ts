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
  whopUpsellNextUrl,
} from "./whop-links";

const IDS = [
  "prod_96k49Zwtiijm6",
  "prod_YGJXYUObnUkHd",
  "prod_JG1sdMkJErmBq",
  "prod_TNOyNh3oVwhjj",
  "prod_DsBYcsCPaLcP0",
  "prod_BH1hKnX4SHBjo",
  "prod_pHnyRT3H66r7L",
  "prod_l05UDirq6MerD",
  "prod_n7H9vuIMOcgZd",
];

describe("Whop catalog", () => {
  it("keeps Mundpay as the live gateway", () => {
    expect(ACTIVE_GATEWAY).toBe("mundpay");
    expect(checkoutLink("27")).toBe(
      "https://checkout.mundpay.com/01a20f28-5c62-7096-b0dc-ad271dfb3b93",
    );
    expect(gatewayCopy().payments).toBe("Payments are processed securely by Mundpay.");
    expect(gatewayCopy().billing).toBe("Billing is processed securely by Mundpay.");
    expect(gatewayCopy().chargedBy).toBe("Your payment was processed securely by Mundpay.");
    expect(gatewayCopy().checkoutTitle).toBe("Seed of Faith — Secure Mundpay Checkout");
    expect(gatewayCopy().checkoutDescription).toBe(
      "Continue to the secure Mundpay checkout for your Seed of Faith guide.",
    );
  });

  it("flips checkout links and processor lines together", () => {
    expect(checkoutLinkForGateway("whop", "27")).toBe(
      "https://whop.com/growth-compass-1e53/seed-of-faith-d6/",
    );
    expect(checkoutLinkForGateway("whop", "47")).toBe(
      "https://whop.com/growth-compass-1e53/roots-of-faith/",
    );
    expect(checkoutLinkForGateway("whop", "77")).toContain("180-sacred-prayers");
    expect(checkoutLinkForGateway("whop", "100")).toContain("240-sacred-prayers");
    expect(checkoutLinkForGateway("whop", "activation")).not.toBe(
      checkoutLinkForGateway("whop", "activationDiscount"),
    );
    expect(checkoutLinkForGateway("whop", "protection")).not.toBe(
      checkoutLinkForGateway("whop", "journey"),
    );
    expect(checkoutLinkForGateway("whop", "psalm91")).toContain("psalm-91");
    expect(gatewayCopyFor("whop").payments).toBe("Payments are processed securely by Whop.");
    expect(gatewayCopyFor("whop").billing).toBe("Payments are processed securely by Whop.");
  });

  it("lists only the nine Growth Compass products", () => {
    expect(WHOP_COMPANY_ID).toBe("biz_9GOcgfajMtmfdi");
    expect(WHOP_PRODUCTS.map((product) => product.productId)).toEqual(IDS);
    expect(Object.keys(WHOP_PRODUCT_BY_ID)).toEqual(IDS);
    expect(new Set(WHOP_PRODUCTS.map((product) => product.checkoutUrl)).size).toBe(9);
    const prayers = Object.fromEntries(
      WHOP_PRODUCTS.filter((product) => product.role === "tier").map((product) => [
        product.key,
        product.prayers,
      ]),
    );
    expect(prayers).toEqual({ "27": 60, "47": 120, "77": 180, "100": 240 });
  });

  it("does not keep any previous Whop plan or checkout id", () => {
    const source = [
      "src/lib/whop-links.ts",
      "src/lib/whop-webhook.ts",
      "src/lib/whop-upsell.server.ts",
    ]
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");
    expect(source).not.toMatch(/\bplan_[A-Za-z0-9]/);
    expect(source).not.toMatch(/\bch_[A-Za-z0-9]/);
  });

  it("uses Whop 1-click for a Whop return and leaves a Mundpay kit link alone", () => {
    expect(prefersWhopUpsell("")).toBe(false);
    expect(prefersWhopUpsell("?k=seed")).toBe(false);
    expect(prefersWhopUpsell("?k=roots&d=1")).toBe(false);
    expect(prefersWhopUpsell("?gateway=whop")).toBe(true);
    expect(prefersWhopUpsell("?payment_id=pay_abc123")).toBe(true);
    expect(prefersWhopUpsell("?k=seed&gateway=whop")).toBe(true);
    expect(prefersWhopUpsell("?receipt_id=pay_abc123&member_id=mber_abc")).toBe(true);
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
});
