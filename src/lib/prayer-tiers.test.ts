import { describe, it, expect } from "vitest";
import { prayerCountForAmount } from "./prayer-tiers";

describe("prayerCountForAmount", () => {
  it("$27 plan (or ~25 EUR) gets 60 prayers", () => {
    expect(prayerCountForAmount(27)).toBe(60);
    expect(prayerCountForAmount(25)).toBe(60);
  });
  it("$47 plan gets 120 prayers", () => expect(prayerCountForAmount(47)).toBe(120));
  it("$77 plan gets 180 prayers", () => expect(prayerCountForAmount(77)).toBe(180));
  it("$100 plan (or ~90 EUR) gets 240 prayers", () => {
    expect(prayerCountForAmount(100)).toBe(240);
    expect(prayerCountForAmount(90)).toBe(240);
  });
});
