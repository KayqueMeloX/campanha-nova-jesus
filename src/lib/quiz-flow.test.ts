import { describe, expect, it } from "vitest";

import { KIT_OFFERS, DS24_NO, DS24_PRODUCT_CHECKOUT, DS24_YES } from "@/config/checkouts";
import { META_PIXEL_ID, UTMIFY_PIXEL_ID } from "@/config/pixels";
import { VTURB_AB_ELEMENT_ID, VTURB_PLAYER_SCRIPT_URL, VTURB_VARIANTS } from "@/config/vturb";
import { mergeQuery } from "@/lib/funnel-session";
import { TIMING, balanceAfterPath } from "@/lib/quiz-flow";

describe("quiz balance", () => {
  it("ends at $6,112,500 when the entered amount is 500", () => {
    expect(balanceAfterPath(500)).toBe(6_112_500);
  });

  it("scales the opening credit with the typed amount", () => {
    expect(balanceAfterPath(1500) - balanceAfterPath(500)).toBe(
      1500 + 1500 * 100 - (500 + 500 * 100),
    );
  });
});

describe("checkout links", () => {
  it("points the four kits at the Digistore24 product ids", () => {
    expect(KIT_OFFERS.map((kit) => [kit.price, kit.prayers, kit.checkoutUrl])).toEqual([
      [27, 60, "https://www.checkout-ds24.com/product/789712"],
      [47, 120, "https://www.checkout-ds24.com/product/789713"],
      [77, 180, "https://www.checkout-ds24.com/product/789714"],
      [100, 240, "https://www.checkout-ds24.com/product/789715"],
    ]);
    expect(DS24_PRODUCT_CHECKOUT.activationPlan).toBe(
      "https://www.checkout-ds24.com/product/789717",
    );
    expect(DS24_PRODUCT_CHECKOUT.activationOffer).toBe(
      "https://www.checkout-ds24.com/product/789718",
    );
    expect(DS24_PRODUCT_CHECKOUT.vipPass).toBe("https://www.checkout-ds24.com/product/789719");
    expect(DS24_PRODUCT_CHECKOUT.holySeals).toBe("https://www.checkout-ds24.com/product/789720");
    expect(DS24_YES).toBe("https://www.checkout-ds24.com/answer/yes?template=light");
    expect(DS24_NO).toBe("https://www.checkout-ds24.com/answer/no");
  });

  it("appends the landing query string without dropping existing params", () => {
    const query =
      "utm_source=ig&utm_medium=cpc&utm_campaign=cmp&utm_content=ad&utm_term=seed&fbclid=fb123";
    const href = mergeQuery("https://www.checkout-ds24.com/product/789712", query);
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe("https://www.checkout-ds24.com/product/789712");
    expect(url.searchParams.get("utm_source")).toBe("ig");
    expect(url.searchParams.get("utm_medium")).toBe("cpc");
    expect(url.searchParams.get("utm_campaign")).toBe("cmp");
    expect(url.searchParams.get("utm_content")).toBe("ad");
    expect(url.searchParams.get("utm_term")).toBe("seed");
    expect(url.searchParams.get("fbclid")).toBe("fb123");

    const yes = new URL(mergeQuery(DS24_YES, "utm_source=ig"));
    expect(yes.searchParams.get("template")).toBe("light");
    expect(yes.searchParams.get("utm_source")).toBe("ig");
  });
});

describe("owner config stays empty of vendor ids", () => {
  it("ships no pixel ids and uses the competitor A/B player", () => {
    expect(META_PIXEL_ID).toBe("");
    expect(UTMIFY_PIXEL_ID).toBe("");
    expect(VTURB_AB_ELEMENT_ID).toBe("ab-6aef8b14a315ca797236aba7");
    expect(VTURB_PLAYER_SCRIPT_URL).toContain("/ab-test/6aef8b14a315ca797236aba7/player.js");
    expect(VTURB_VARIANTS.map((variant) => variant.ctaRevealSeconds)).toEqual([120, 300]);
  });

  it("keeps the transformation wait short and the step gap at the competitor 600ms", () => {
    expect(TIMING.loadingMs).toBe(5000);
    expect(TIMING.answerPauseMs).toBe(600);
  });
});
