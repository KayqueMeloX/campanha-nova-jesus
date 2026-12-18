import { describe, expect, it } from "vitest";
import { checkoutPath, checkoutTier, isFrontCheckoutTier } from "./checkout-path";

describe("price-specific checkout navigation", () => {
  it.each(["27", "47", "77", "100"])("uses a distinct path for the $%s kit", (tier) => {
    expect(checkoutPath(tier)).toBe(`/checkout/${tier}`);
    expect(isFrontCheckoutTier(tier)).toBe(true);
  });
  it("preserves attribution but removes conflicting selectors", () => {
    const search =
      "?plan=journey&seed=27&id=47&tier=47&amt=47&utm_content=creative%7C123&fbclid=click";
    expect(checkoutPath("100", search)).toBe(
      "/checkout/100?utm_content=creative%7C123&fbclid=click",
    );
    expect(checkoutTier(new URLSearchParams(search), "100")).toBe("100");
  });
  it.each(["plan", "seed", "id", "tier", "amt"])("retains legacy %s selection", (key) => {
    expect(checkoutTier(new URLSearchParams(`${key}=77`))).toBe("77");
  });
  it.each([
    ["seed", "27"],
    ["roots", "47"],
    ["harvest", "77"],
    ["legacy", "100"],
    ["27", "27"],
    ["47", "47"],
    ["77", "77"],
    ["100", "100"],
  ])("maps plan=%s onto the $%s kit", (plan, tier) => {
    expect(checkoutTier(new URLSearchParams(`plan=${plan}`))).toBe(tier);
    expect(checkoutTier(new URLSearchParams(`seed=${plan.toUpperCase()}`))).toBe(tier);
  });
  it("keeps upsells on their distinct existing product keys", () => {
    expect(checkoutPath("journey", "?utm_source=facebook")).toBe(
      "/checkout?utm_source=facebook&plan=journey",
    );
    expect(isFrontCheckoutTier("journey")).toBe(false);
    expect(isFrontCheckoutTier("999")).toBe(false);
    expect(checkoutTier(new URLSearchParams())).toBe("27");
  });
});
