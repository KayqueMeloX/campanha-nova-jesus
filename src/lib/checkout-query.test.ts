import { describe, expect, it } from "vitest";

import { withForwardedQuery } from "@/lib/checkout-query";

describe("withForwardedQuery", () => {
  it("returns null when the checkout URL is empty or invalid", () => {
    expect(withForwardedQuery("", "?utm_source=ads")).toBeNull();
    expect(withForwardedQuery("   ", "?fbclid=abc")).toBeNull();
    expect(withForwardedQuery("/checkout", "?utm_source=ads")).toBeNull();
    expect(withForwardedQuery("not a url", "")).toBeNull();
  });

  it("leaves a configured URL unchanged when the page has no query string", () => {
    expect(withForwardedQuery("https://checkout.example/seed", "")).toBe(
      "https://checkout.example/seed",
    );
  });

  it("copies utm parameters and fbclid and leaves other parameters behind", () => {
    const href = withForwardedQuery(
      "https://checkout.example/seed?plan=1",
      "?utm_source=ads&utm_medium=cpc&fbclid=click&ref=internal&gclid=skip",
    );

    expect(href).toBe(
      "https://checkout.example/seed?plan=1&utm_source=ads&utm_medium=cpc&fbclid=click",
    );
  });
});
