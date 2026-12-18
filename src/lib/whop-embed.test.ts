import { describe, expect, it } from "vitest";
import { checkoutTier } from "./checkout-path";
import { WHOP_PRODUCTS, whopPlanId } from "./whop-links";
import {
  embeddedPlanCopy,
  faithActivationReturnUrl,
  offerBackHref,
  whopEmbedPlanId,
  whopUtmRecord,
} from "./whop-embed";

describe("embedded Whop plans", () => {
  it("reads each front kit plan from the Whop catalog", () => {
    for (const product of WHOP_PRODUCTS.filter((item) => item.role === "tier")) {
      expect(whopEmbedPlanId(product.key)).toBe(product.planId);
      expect(whopPlanId(product.key)).toBe(product.planId);
    }
    expect(whopEmbedPlanId("activation")).toBeUndefined();
    expect(whopEmbedPlanId("journey")).toBeUndefined();
  });

  it("uses the offer kit title and name", () => {
    expect(embeddedPlanCopy("27")).toEqual({
      title: "Seed of Faith — 60 Sacred Prayers",
      subtitle: "Essential Blessing Kit",
    });
    expect(embeddedPlanCopy("47")?.title).toBe("Roots of Faith — 120 Sacred Prayers");
    expect(embeddedPlanCopy("47")?.subtitle).toBe("Family & Provision Kit");
    expect(embeddedPlanCopy("77")?.title).toBe("Harvest of Faith — 180 Sacred Prayers");
    expect(embeddedPlanCopy("77")?.subtitle).toBe("Restoration Kit");
    expect(embeddedPlanCopy("100")?.title).toBe("Legacy of Faith — 240 Sacred Prayers");
    expect(embeddedPlanCopy("100")?.subtitle).toBe("Complete Kingdom Kit");
  });

  it("resolves the static offer seed onto the same plan", () => {
    expect(whopEmbedPlanId(checkoutTier(new URLSearchParams("seed=77")))).toBe(
      "plan_6YhMHE49GXoXK",
    );
    expect(whopEmbedPlanId(checkoutTier(new URLSearchParams("plan=activation")))).toBeUndefined();
  });

  it("returns to the offer with campaign params and without the kit selector", () => {
    expect(offerBackHref("?utm_source=meta&fbclid=click&seed=27&plan=47")).toBe(
      "/offer?utm_source=meta&fbclid=click",
    );
    expect(offerBackHref("")).toBe("/offer");
  });

  it("continues to faith activation with the receipt and the ad click", () => {
    const url = new URL(
      faithActivationReturnUrl(
        "https://jesuscristoapp.com",
        "utm_source=meta&utm_campaign=faith&fbclid=click&email=Buyer@Faith.com",
        "100",
        { receiptId: "pay_receipt1" },
      ),
    );
    expect(url.origin + url.pathname).toBe("https://jesuscristoapp.com/faith-activation");
    expect(url.searchParams.get("gateway")).toBe("whop");
    expect(url.searchParams.get("plan")).toBe("100");
    expect(url.searchParams.get("utm_source")).toBe("meta");
    expect(url.searchParams.get("utm_campaign")).toBe("faith");
    expect(url.searchParams.get("fbclid")).toBe("click");
    expect(url.searchParams.get("email")).toBe("buyer@faith.com");
    expect(url.searchParams.get("receipt_id")).toBe("pay_receipt1");
    expect(url.searchParams.get("payment_id")).toBe("pay_receipt1");
    expect(whopUtmRecord(url.searchParams)).toEqual({ utm_source: "meta", utm_campaign: "faith" });
  });
});
