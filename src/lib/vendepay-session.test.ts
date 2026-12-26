import { afterEach, describe, expect, it } from "vitest";
import {
  VENDEPAY_GATEWAY_KEY,
  prefersVendePayUpsell,
  rememberVendePayVisit,
  vendepayFunnelSearch,
  vendepayUpsellHref,
} from "./vendepay-session";
import { VENDEPAY_UPSELL_LINKS } from "./vendepay-links";
import { prefersKashPayUpsell, rememberKashPayVisit } from "./kashpay-session";

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = `${VENDEPAY_GATEWAY_KEY}=; Path=/; Max-Age=0`;
});

describe("VendePay upsell mapping", () => {
  it("routes the $97 activation plan to its VendePay checkout", () => {
    expect(VENDEPAY_UPSELL_LINKS.activation).toBe(
      "https://checkout.vendepay.com.br/c/d5debc07-5947-4c5a-9edc-23d9a389669c",
    );
  });
  it("routes the $47 wheel downsell to its distinct VendePay checkout", () => {
    expect(VENDEPAY_UPSELL_LINKS.activationDiscount).toBe(
      "https://checkout.vendepay.com.br/c/5d777208-ff32-4b9f-8c58-c0f1d1b7c08d",
    );
    expect(VENDEPAY_UPSELL_LINKS.activationDiscount).not.toBe(VENDEPAY_UPSELL_LINKS.activation);
  });
  it("routes the $37 Sanctuary pass to its VendePay checkout", () => {
    expect(VENDEPAY_UPSELL_LINKS.journey).toBe(
      "https://checkout.vendepay.com.br/c/50b2f87b-94ac-4910-8463-6fc615258a22",
    );
  });
  it("routes the $47 Holy Seals to their own VendePay checkout", () => {
    expect(VENDEPAY_UPSELL_LINKS.protection).toBe(
      "https://checkout.vendepay.com.br/c/8a0d47d8-c247-4ff1-86f8-531aebdaa862",
    );
    expect(VENDEPAY_UPSELL_LINKS.protection).not.toBe(VENDEPAY_UPSELL_LINKS.journey);
    expect(VENDEPAY_UPSELL_LINKS.protection).not.toBe(VENDEPAY_UPSELL_LINKS.activationDiscount);
  });
});

describe("VendePay buyer memory", () => {
  it("treats a bare return as VendePay after the front checkout was remembered", () => {
    expect(prefersVendePayUpsell("")).toBe(false);
    rememberVendePayVisit("?utm_source=meta&fbclid=click&email=buyer%40faith.com");
    expect(prefersVendePayUpsell("")).toBe(true);
    expect(prefersKashPayUpsell("")).toBe(false);
    expect(vendepayFunnelSearch("")).toContain("utm_source=meta");
    expect(vendepayFunnelSearch("")).toContain("fbclid=click");
    const href = new URL(vendepayUpsellHref("activation", ""));
    expect(href.origin + href.pathname).toBe(VENDEPAY_UPSELL_LINKS.activation);
    expect(href.searchParams.get("utm_source")).toBe("meta");
    expect(href.searchParams.get("email")).toBe("buyer@faith.com");
  });

  it("lets a Whop return win over a leftover VendePay marker", () => {
    rememberVendePayVisit("?utm_source=meta");
    expect(prefersVendePayUpsell("?gateway=whop&payment_id=pay_abc123")).toBe(false);
    expect(prefersVendePayUpsell("")).toBe(false);
  });

  it("leaves a Mundpay kit link on the Mundpay path", () => {
    rememberVendePayVisit("");
    expect(prefersVendePayUpsell("?k=seed")).toBe(false);
  });

  it("lets a VendePay visit replace a leftover KashPay marker", () => {
    rememberKashPayVisit("?utm_source=meta");
    expect(prefersKashPayUpsell("")).toBe(true);
    rememberVendePayVisit("?utm_source=meta");
    expect(prefersVendePayUpsell("")).toBe(true);
    expect(prefersKashPayUpsell("")).toBe(false);
  });
});
