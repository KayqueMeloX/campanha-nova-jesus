import { afterEach, describe, expect, it } from "vitest";
import {
  KASHPAY_GATEWAY_KEY,
  kashpayFunnelSearch,
  kashpayUpsellHref,
  prefersKashPayUpsell,
  rememberKashPayVisit,
} from "./kashpay-session";
import { KASHPAY_UPSELL_LINKS } from "./kashpay-links";

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = `${KASHPAY_GATEWAY_KEY}=; Path=/; Max-Age=0`;
});

describe("KashPay upsell mapping", () => {
  it("routes the $97 activation plan to its KashPay checkout", () => {
    expect(KASHPAY_UPSELL_LINKS.activation).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798059183203",
    );
  });
  it("routes the $47 wheel downsell to its distinct KashPay checkout", () => {
    expect(KASHPAY_UPSELL_LINKS.activationDiscount).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798059233060",
    );
    expect(KASHPAY_UPSELL_LINKS.activationDiscount).not.toBe(KASHPAY_UPSELL_LINKS.activation);
  });
  it("routes the $37 Sanctuary pass to its KashPay checkout", () => {
    expect(KASHPAY_UPSELL_LINKS.journey).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798059258294",
    );
  });
  it("routes the $47 Holy Seals to their own KashPay checkout", () => {
    expect(KASHPAY_UPSELL_LINKS.protection).toBe(
      "https://checkout.kashpay.com.br/checkout/checkout-1798059274871",
    );
    expect(KASHPAY_UPSELL_LINKS.protection).not.toBe(KASHPAY_UPSELL_LINKS.journey);
    expect(KASHPAY_UPSELL_LINKS.protection).not.toBe(KASHPAY_UPSELL_LINKS.activationDiscount);
  });
});

describe("KashPay buyer memory", () => {
  it("treats a bare return as KashPay after the front checkout was remembered", () => {
    expect(prefersKashPayUpsell("")).toBe(false);
    rememberKashPayVisit("?utm_source=meta&fbclid=click&email=buyer%40faith.com");
    expect(prefersKashPayUpsell("")).toBe(true);
    expect(kashpayFunnelSearch("")).toContain("utm_source=meta");
    expect(kashpayFunnelSearch("")).toContain("fbclid=click");
    const href = new URL(kashpayUpsellHref("activation", ""));
    expect(href.origin + href.pathname).toBe(KASHPAY_UPSELL_LINKS.activation);
    expect(href.searchParams.get("utm_source")).toBe("meta");
    expect(href.searchParams.get("email")).toBe("buyer@faith.com");
  });

  it("lets a Whop return win over a leftover KashPay marker", () => {
    rememberKashPayVisit("?utm_source=meta");
    expect(prefersKashPayUpsell("?gateway=whop&payment_id=pay_abc123")).toBe(false);
    expect(prefersKashPayUpsell("")).toBe(false);
  });

  it("leaves a Mundpay kit link on the Mundpay path", () => {
    rememberKashPayVisit("");
    expect(prefersKashPayUpsell("?k=seed")).toBe(false);
  });
});
