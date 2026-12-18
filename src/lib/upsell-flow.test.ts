import { describe, expect, it } from "vitest";
import { upsellForWhopPayment, tierForWhopPayment } from "./whop-webhook";
import { upsellCheckoutUrl } from "./upsell-flow";

describe("upsells", () => {
  it("a $47 Holy Seals payment is not treated as the 120-prayer kit", () => {
    const d = { product_id: "prod_l05UDirq6MerD", subtotal: 47 };
    expect(upsellForWhopPayment(d)).toBe("protection");
    expect(tierForWhopPayment(d)).toBeUndefined();
  });
  it("a front $47 product still gets 120 prayers", () => {
    expect(tierForWhopPayment({ product_id: "prod_YGJXYUObnUkHd" })).toBe(120);
  });
  it("upsell checkout keeps UTMs and drops purchase params", () => {
    expect(upsellCheckoutUrl("journey", "?paid=true&amt=27&utm_source=FB")).toBe("/checkout?plan=journey&utm_source=FB");
  });
  it("keeps Sanctuary campaign attribution without charging the previous purchase again", () => {
    const url = new URL(upsellCheckoutUrl("journey", "?paid=true&amt=47&tier=120&email=buyer%40example.com&upsell_paid=true&utm_source=facebook&utm_campaign=faith&utm_content=creative-37&fbclid=click-37"), "https://jesuscristoapp.com");
    expect(url.pathname).toBe("/checkout");
    expect(Object.fromEntries(url.searchParams)).toEqual({ plan: "journey", utm_source: "facebook", utm_campaign: "faith", utm_content: "creative-37", fbclid: "click-37" });
  });
});
