import { describe, expect, it } from "vitest";

import {
  DS24_NO,
  DS24_ORDER_BUMP,
  DS24_PRODUCT_CHECKOUT,
  DS24_SITE_PATHS,
  DS24_YES,
  KIT_OFFERS,
} from "@/config/checkouts";
import { OFFER_PITCH_SECONDS, OFFER_VSL_POSTER, OFFER_VSL_SRC } from "@/config/offer-vsl";
import { META_PIXEL_ID, UTMIFY_PIXEL_ID } from "@/config/pixels";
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
    expect(DS24_ORDER_BUMP.id).toBe(789716);
    expect(DS24_SITE_PATHS).toEqual({
      sales: "/offer",
      thankYou: "/ds/order-confirmed",
      refund: "/ds/refund",
      activationPlan: "/ds/activation-plan",
      activationOffer: "/ds/activation-offer",
      vipPass: "/ds/vip-pass",
      holySeals: "/ds/holy-seals",
    });
  });

  it("keeps Digistore24 able to recognize a Yes link after UTMs are added", () => {
    const href = mergeQuery(DS24_YES, "utm_source=ig&utm_medium=cpc&fbclid=fb123");
    const match = href.match(/(.*\/answer\/)(yes|no)(\/*|\/*\?.*)$/i);
    expect(match?.[2]).toBe("yes");
    expect(match?.[3]).toContain("template=light");
    expect(match?.[3]).toContain("utm_source=ig");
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
  it("ships no pixel ids and reveals seeds after the Time to Thrive pitch", () => {
    expect(META_PIXEL_ID).toBe("");
    expect(UTMIFY_PIXEL_ID).toBe("");
    expect(OFFER_PITCH_SECONDS).toBe(300);
    expect(OFFER_VSL_SRC).toBe("/media/vsl-time-to-thrive.mp4");
    expect(OFFER_VSL_POSTER).toBe("/media/vsl-time-to-thrive-poster.jpg");
  });

  it("keeps the transformation wait short and the step gap at the competitor 600ms", () => {
    expect(TIMING.loadingMs).toBe(5000);
    expect(TIMING.answerPauseMs).toBe(600);
  });
});
