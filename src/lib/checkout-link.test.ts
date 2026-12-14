import { describe, expect, it } from "vitest";

import { whopCheckout } from "@/config/whop-checkout";
import { withTrackingQuery } from "@/lib/checkout-link";

describe("whop checkout config", () => {
  it("starts with an empty url for each kit", () => {
    expect(whopCheckout).toEqual({
      seed: "",
      roots: "",
      harvest: "",
      legacy: "",
    });
  });
});

describe("withTrackingQuery", () => {
  const checkout = "https://checkout.example/buy";

  it("returns an empty string when the checkout url is blank", () => {
    expect(withTrackingQuery("", "?utm_source=fb&fbclid=abc")).toBe("");
    expect(withTrackingQuery("   ", "?utm_source=fb")).toBe("");
  });

  it("returns an empty string when the checkout url is not a url", () => {
    expect(withTrackingQuery("/not-a-checkout", "?utm_source=fb")).toBe("");
  });

  it("copies utm params and fbclid onto the checkout url", () => {
    expect(withTrackingQuery(checkout, "?utm_source=fb&utm_medium=cpc&fbclid=IwAR&page=1")).toBe(
      "https://checkout.example/buy?utm_source=fb&utm_medium=cpc&fbclid=IwAR",
    );
  });

  it("leaves the checkout url unchanged when no tracking params are present", () => {
    expect(withTrackingQuery(checkout, "?ref=home")).toBe(checkout);
    expect(withTrackingQuery(checkout, "")).toBe(checkout);
  });

  it("keeps parameters that are already on the checkout url", () => {
    expect(withTrackingQuery(`${checkout}?plan=seed`, "utm_source=ig&fbclid=click")).toBe(
      "https://checkout.example/buy?plan=seed&utm_source=ig&fbclid=click",
    );
  });
});
