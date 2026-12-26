import { describe, expect, it } from "vitest";
import {
  VENDEPAY_FRONT_LINKS,
  VENDEPAY_UPSELL_LINKS,
  VENDEPAY_VIP_LINKS,
  isVendePayFrontCheckout,
  offerCheckoutPath,
  vendepayCheckoutUrl,
  vendepayUpsellUrl,
  vendepayVipUrl,
} from "./vendepay-links";

describe("VendePay front-kit checkout mapping", () => {
  it("routes the $27 Seed kit to its VendePay checkout", () => {
    expect(vendepayCheckoutUrl("27")).toBe(
      "https://checkout.vendepay.com.br/c/b4fc3370-b0ae-4c84-805d-bbdf9af02f8b",
    );
  });
  it("routes the $47 Roots kit to its VendePay checkout", () => {
    expect(vendepayCheckoutUrl("47")).toBe(
      "https://checkout.vendepay.com.br/c/cb636cae-96ed-4826-9e45-f2258428f441",
    );
  });
  it("routes the $77 Harvest kit to its VendePay checkout", () => {
    expect(vendepayCheckoutUrl("77")).toBe(
      "https://checkout.vendepay.com.br/c/698baf6d-f5d4-4a73-aad6-79af288e90de",
    );
  });
  it("routes the $100 Legacy kit to its VendePay checkout", () => {
    expect(vendepayCheckoutUrl("100")).toBe(
      "https://checkout.vendepay.com.br/c/c824cf36-733d-4141-9095-63610d1f81b9",
    );
  });
  it("keeps each VendePay URL on its own kit", () => {
    expect(new Set(Object.values(VENDEPAY_FRONT_LINKS)).size).toBe(4);
    expect(vendepayCheckoutUrl("activation")).toBeUndefined();
    expect(vendepayCheckoutUrl("journey")).toBeUndefined();
  });
  it("maps kit aliases onto the same VendePay checkouts", () => {
    expect(vendepayCheckoutUrl("seed")).toBe(VENDEPAY_FRONT_LINKS["27"]);
    expect(vendepayCheckoutUrl("roots")).toBe(VENDEPAY_FRONT_LINKS["47"]);
    expect(vendepayCheckoutUrl("harvest")).toBe(VENDEPAY_FRONT_LINKS["77"]);
    expect(vendepayCheckoutUrl("legacy")).toBe(VENDEPAY_FRONT_LINKS["100"]);
  });
});

describe("VendePay upsell and VIP mapping", () => {
  it("routes each post-purchase offer to its own VendePay checkout", () => {
    expect(vendepayUpsellUrl("activation")).toBe(
      "https://checkout.vendepay.com.br/c/d5debc07-5947-4c5a-9edc-23d9a389669c",
    );
    expect(vendepayUpsellUrl("activationDiscount")).toBe(
      "https://checkout.vendepay.com.br/c/5d777208-ff32-4b9f-8c58-c0f1d1b7c08d",
    );
    expect(vendepayUpsellUrl("journey")).toBe(
      "https://checkout.vendepay.com.br/c/50b2f87b-94ac-4910-8463-6fc615258a22",
    );
    expect(vendepayUpsellUrl("protection")).toBe(
      "https://checkout.vendepay.com.br/c/8a0d47d8-c247-4ff1-86f8-531aebdaa862",
    );
    expect(new Set(Object.values(VENDEPAY_UPSELL_LINKS)).size).toBe(4);
    expect(VENDEPAY_UPSELL_LINKS.activationDiscount).not.toBe(VENDEPAY_FRONT_LINKS["47"]);
    expect(VENDEPAY_UPSELL_LINKS.protection).not.toBe(VENDEPAY_UPSELL_LINKS.journey);
  });
  it("routes each VIP Blessing tier to its own VendePay checkout", () => {
    expect(vendepayVipUrl("vip147")).toBe(
      "https://checkout.vendepay.com.br/c/43d33fbe-ab76-499b-82da-5b23b0daf498",
    );
    expect(vendepayVipUrl("vip197")).toBe(
      "https://checkout.vendepay.com.br/c/446cc8d6-a551-47f0-8009-1b75951ce64c",
    );
    expect(vendepayVipUrl("vip297")).toBe(
      "https://checkout.vendepay.com.br/c/a313e399-c813-47c5-ac75-2c20ba72a612",
    );
    expect(new Set(Object.values(VENDEPAY_VIP_LINKS)).size).toBe(3);
  });
  it("keeps all 11 VendePay checkout URLs distinct", () => {
    const urls = [
      ...Object.values(VENDEPAY_FRONT_LINKS),
      ...Object.values(VENDEPAY_UPSELL_LINKS),
      ...Object.values(VENDEPAY_VIP_LINKS),
    ];
    expect(urls).toHaveLength(11);
    expect(new Set(urls).size).toBe(11);
  });
});

describe("offer VendePay handoff", () => {
  it("sends /offer buttons through /checkout/<tier> with the VendePay marker", () => {
    expect(offerCheckoutPath("27")).toBe("/checkout/27?gateway=vendepay");
    expect(offerCheckoutPath("100", "?utm_source=meta&fbclid=click")).toBe(
      "/checkout/100?utm_source=meta&fbclid=click&gateway=vendepay",
    );
  });
  it("treats an unmarked checkout visit as Whop unless the VendePay marker is present", () => {
    expect(isVendePayFrontCheckout("", "27")).toBe(false);
    expect(isVendePayFrontCheckout("?utm_source=meta", "47")).toBe(false);
    expect(isVendePayFrontCheckout("?gateway=vendepay", "77")).toBe(true);
    expect(isVendePayFrontCheckout("?gateway=whop", "100")).toBe(false);
    expect(isVendePayFrontCheckout("?gateway=kashpay", "77")).toBe(false);
    expect(isVendePayFrontCheckout("?gateway=vendepay", "activation")).toBe(false);
  });
});
