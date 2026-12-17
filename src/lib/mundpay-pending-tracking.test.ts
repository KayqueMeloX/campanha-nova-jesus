import { describe, expect, it } from "vitest";
import { cleanedTracking, hasPendingUtms, mergeTracking } from "./mundpay-pending-tracking";
import { fillStoredTracking } from "./stripe-attribution";

describe("pending order tracking", () => {
  it("keeps only the ad keys and drops blanks", () => {
    expect(cleanedTracking({
      utm_campaign: " camp ", utm_content: "", utm_source: "FB", fbclid: "click", junk: "no", xcod: "x",
    })).toEqual({ utm_campaign: "camp", utm_source: "FB", fbclid: "click", xcod: "x" });
    expect(hasPendingUtms({ utm_content: "ad" })).toBe(true);
    expect(hasPendingUtms({ utm_source: "FB" })).toBe(false);
  });
  it("lets the paid order's own values win and keeps stored values it lacks", () => {
    expect(mergeTracking(
      { utm_source: "ig", utm_campaign: "" },
      { utm_source: "FB", utm_campaign: "camp", utm_content: "ad", fbclid: "click" },
    )).toEqual({ utm_source: "ig", utm_campaign: "camp", utm_content: "ad", fbclid: "click" });
  });
});

describe("checkout handoff stored tracking", () => {
  it("fills missing ad params from pf_tracking and leaves URL values in place", () => {
    localStorage.setItem("pf_tracking", JSON.stringify({
      utm_source: "FB", utm_campaign: "stored-camp", utm_content: "stored-ad", fbclid: "stored-click", sck: "s", xcod: "x",
    }));
    const params = new URLSearchParams("utm_campaign=url-camp");
    fillStoredTracking(params);
    expect(params.get("utm_campaign")).toBe("url-camp");
    expect(params.get("utm_source")).toBe("FB");
    expect(params.get("utm_content")).toBe("stored-ad");
    expect(params.get("fbclid")).toBe("stored-click");
    expect(params.get("xcod")).toBe("x");
    localStorage.clear();
  });
});
