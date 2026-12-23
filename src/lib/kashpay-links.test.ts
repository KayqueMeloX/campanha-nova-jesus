import { describe, expect, it } from "vitest";
import {
  KASHPAY_FRONT_LINKS,
  isKashPayFrontCheckout,
  kashpayCheckoutUrl,
  offerCheckoutPath,
} from "./kashpay-links";

describe("KashPay front-kit checkout mapping", () => {
  it("routes the $27 Seed kit to its KashPay checkout", () => {
    expect(kashpayCheckoutUrl("27")).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798058520142",
    );
  });
  it("routes the $47 Roots kit to its KashPay checkout", () => {
    expect(kashpayCheckoutUrl("47")).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798058586059",
    );
  });
  it("routes the $77 Harvest kit to its KashPay checkout", () => {
    expect(kashpayCheckoutUrl("77")).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798058595236",
    );
  });
  it("routes the $100 Legacy kit to its KashPay checkout", () => {
    expect(kashpayCheckoutUrl("100")).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798058604289",
    );
  });
  it("keeps each KashPay URL on its own kit", () => {
    expect(new Set(Object.values(KASHPAY_FRONT_LINKS)).size).toBe(4);
    expect(kashpayCheckoutUrl("activation")).toBeUndefined();
    expect(kashpayCheckoutUrl("journey")).toBeUndefined();
  });
  it("maps kit aliases onto the same KashPay checkouts", () => {
    expect(kashpayCheckoutUrl("seed")).toBe(KASHPAY_FRONT_LINKS["27"]);
    expect(kashpayCheckoutUrl("roots")).toBe(KASHPAY_FRONT_LINKS["47"]);
    expect(kashpayCheckoutUrl("harvest")).toBe(KASHPAY_FRONT_LINKS["77"]);
    expect(kashpayCheckoutUrl("legacy")).toBe(KASHPAY_FRONT_LINKS["100"]);
  });
});

describe("offer KashPay handoff", () => {
  it("sends /offer buttons through /checkout/<tier> with the KashPay marker", () => {
    expect(offerCheckoutPath("27")).toBe("/checkout/27?gateway=kashpay");
    expect(offerCheckoutPath("100", "?utm_source=meta&fbclid=click")).toBe(
      "/checkout/100?utm_source=meta&fbclid=click&gateway=kashpay",
    );
  });
  it("treats an unmarked checkout visit as Whop unless the KashPay marker is present", () => {
    expect(isKashPayFrontCheckout("", "27")).toBe(false);
    expect(isKashPayFrontCheckout("?utm_source=meta", "47")).toBe(false);
    expect(isKashPayFrontCheckout("?gateway=kashpay", "77")).toBe(true);
    expect(isKashPayFrontCheckout("?gateway=whop", "100")).toBe(false);
    expect(isKashPayFrontCheckout("?gateway=kashpay", "activation")).toBe(false);
  });
});
