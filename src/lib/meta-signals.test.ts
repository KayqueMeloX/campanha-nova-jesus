import { describe, expect, it } from "vitest";
import { browserLookupKeys, clientIpFromHeaders, fbclidKey, hexIdCandidates, metaEventSchema, trackingLookupKeys } from "./meta-signals";

const LEAD = "64f1a2b3c4d5e6f708192a3b";

describe("checkout signal lookup keys", () => {
  it("finds the UTMify lead id even when it is glued to a hex-looking prefix", () => {
    expect(hexIdCandidates(`FBjLj6${LEAD}`)).toContain(LEAD);
    expect(hexIdCandidates("FB")).toEqual([]);
  });
  it("builds the browser keys from the stored lead and the ad click", () => {
    expect(browserLookupKeys({ search: "?fbclid=IwAR0abc_DEF-1", leadJson: JSON.stringify({ _id: LEAD }) })).toEqual([LEAD, "fbclid:IwAR0abc_DEF-1"]);
    expect(browserLookupKeys({ search: "", leadJson: "not json", fbc: "fb.1.1700000000000.IwAR0cookie" })).toEqual(["fbclid:IwAR0cookie"]);
    expect(browserLookupKeys({ search: `?utm_source=FBjLj6${LEAD}`, leadJson: null })).toContain(LEAD);
    expect(browserLookupKeys({ search: "", leadJson: JSON.stringify({ _id: "<script>" }) })).toEqual([]);
  });
  it("gives the webhook the same keys the browser saved", () => {
    const longClick = "IwY2xjawE".padEnd(180, "x");
    const saved = browserLookupKeys({ search: `?fbclid=${longClick}`, leadJson: JSON.stringify({ _id: LEAD }) });
    const fromOrder = trackingLookupKeys({ utm_source: `FBjLj6${LEAD}`, sck: "abc", fbclid: longClick });
    for (const key of saved) expect(fromOrder).toContain(key);
    expect(saved.every((k) => k.length <= 120)).toBe(true);
    expect(trackingLookupKeys({ utm_content: "ad name|123::IwAR0embeddedclickid::" })).toEqual(["fbclid:IwAR0embeddedclickid"]);
    expect(trackingLookupKeys({ utm_campaign: "plain" })).toEqual([]);
  });
  it("rejects a click id with unexpected characters", () => {
    expect(fbclidKey("abc def")).toBeNull();
    expect(fbclidKey("")).toBeNull();
  });
});

describe("visitor IP from proxy headers", () => {
  it("prefers cf-connecting-ip, then the first forwarded address, then x-real-ip", () => {
    expect(clientIpFromHeaders(new Headers({ "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.1" }))).toBe("203.0.113.9");
    expect(clientIpFromHeaders(new Headers({ "x-forwarded-for": "198.51.100.1, 10.0.0.1" }))).toBe("198.51.100.1");
    expect(clientIpFromHeaders(new Headers({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
    expect(clientIpFromHeaders(new Headers({ "x-forwarded-for": "not an ip" }))).toBeUndefined();
  });
});

describe("public Meta event body", () => {
  const base = { event_name: "InitiateCheckout", event_id: "ic_77_1800000000000" };
  const ok = (extra: Record<string, unknown>) => metaEventSchema.safeParse({ ...base, ...extra }).success;
  it("accepts only Lead and InitiateCheckout", () => {
    expect(ok({})).toBe(true);
    expect(ok({ event_name: "Lead" })).toBe(true);
    expect(ok({ event_name: "Purchase" })).toBe(false);
    expect(ok({ event_name: "UpsellPurchase" })).toBe(false);
  });
  it("limits the value, currency, id, keys and source page", () => {
    expect(ok({ value: 100, currency: "USD" })).toBe(true);
    expect(ok({ value: 501 })).toBe(false);
    expect(ok({ value: -1 })).toBe(false);
    expect(ok({ currency: "BRL" })).toBe(false);
    expect(ok({ event_id: "x".repeat(101) })).toBe(false);
    expect(ok({ keys: [LEAD, "fbclid:IwAR0abc"] })).toBe(true);
    expect(ok({ keys: Array.from({ length: 7 }, (_, i) => `k${i}`) })).toBe(false);
    expect(ok({ keys: ["x".repeat(121)] })).toBe(false);
    expect(ok({ keys: ["has space"] })).toBe(false);
    expect(ok({ event_source_url: "https://jesuscristoapp.com/checkout/77?utm_source=FB" })).toBe(true);
    expect(ok({ event_source_url: "https://jesuscristoapp2.lovable.app/checkout/77" })).toBe(true);
    expect(ok({ event_source_url: "https://id-preview--55115ad6-c287-4469-9b61-a05dd6ff3ac2.lovable.app/quiz" })).toBe(true);
    expect(ok({ event_source_url: "https://id-preview--2bad1215-3252-4cdb-a8e1-36d7683abee7.lovable.app/quiz" })).toBe(true);
    expect(ok({ event_source_url: "https://jesuscristoapp.com.evil.example/checkout" })).toBe(false);
    expect(ok({ event_source_url: "https://other-project.lovable.app/" })).toBe(false);
    expect(ok({ email: "a@b.test" })).toBe(false);
  });
});
