import { describe, expect, it, vi } from "vitest";
import { completeAdTracking, fetchAccountAds, needsAdLookup, resolveAdTracking, type MetaAdRef } from "./meta-ad-lookup";

const campaign = { id: "120252955145610551", name: "BID CAP 1-1-1 - ORACAO SILENCIOSA" };
const adset = { id: "120253027266970551", name: "CONJUNTO ESCADINHA 3 - BID 100 - ORACAO SILENCIOSA" };
const escadinha: MetaAdRef = { id: "120253027267710551", name: "Anúncio Escadinha 3 (€100) - Oração Silenciosa", active: true, campaign, adset };
const otherCampaign = { id: "120252626915250551", name: "BID CAP JESUS ESCALA" };
const otherAdset = { id: "120252626915470551", name: "CONJUNTO ESCALA" };
const lostA: MetaAdRef = { id: "120252626941310551", name: "Anuncio Lost Next Step", active: true, campaign: otherCampaign, adset: otherAdset };
const lostB: MetaAdRef = { id: "120252700000000001", name: "Anuncio Lost Next Step", active: true, campaign, adset };
const ads = [escadinha, lostA];

describe("ad id recovery for UTMify", () => {
  it("adds the ad id when the sale arrives with only the ad name", () => {
    const out = completeAdTracking({ utm_source: "FB", utm_content: "Anúncio Escadinha 3 (€100) - Oração Silenciosa" }, ads);
    expect(out["utm_content"]).toBe("Anúncio Escadinha 3 (€100) - Oração Silenciosa|120253027267710551");
    expect(out["utm_campaign"]).toBe(`${campaign.name}|${campaign.id}`);
    expect(out["utm_medium"]).toBe(`${adset.name}|${adset.id}`);
  });
  it("still finds the ad when accents and symbols were damaged or the name was cut short", () => {
    expect(completeAdTracking({ utm_content: "Anuncio Escadinha 3 (100) - Oracao Silenciosa" }, ads)["utm_content"]).toBe(`${escadinha.name}|${escadinha.id}`);
    expect(completeAdTracking({ utm_content: "An%C3%BAncio+Escadinha+3+(" }, ads)["utm_content"]).toBe(`${escadinha.name}|${escadinha.id}`);
  });
  it("leaves a sale that already carries the ad id untouched", () => {
    const tracking = { utm_source: "FB", utm_content: "Anuncio Lost Next Step|999000111222::IwZXh0bg" };
    expect(needsAdLookup(tracking)).toBe(false);
    expect(completeAdTracking(tracking, ads)).toBe(tracking);
  });
  it("uses the campaign to choose between two ads with the same name", () => {
    const both = [escadinha, lostA, lostB];
    expect(completeAdTracking({ utm_content: "Anuncio Lost Next Step", utm_campaign: `${otherCampaign.name}|${otherCampaign.id}` }, both)["utm_content"]).toBe(`${lostA.name}|${lostA.id}`);
    expect(completeAdTracking({ utm_content: "Anuncio Lost Next Step", utm_campaign: campaign.name }, both)["utm_content"]).toBe(`${lostB.name}|${lostB.id}`);
  });
  it("does not guess when two running ads share the name and nothing tells them apart", () => {
    const tracking = { utm_content: "Anuncio Lost Next Step" };
    expect(completeAdTracking(tracking, [lostA, lostB])).toBe(tracking);
  });
  it("prefers the running ad over a paused copy with the same name", () => {
    expect(completeAdTracking({ utm_content: "Anuncio Lost Next Step" }, [lostA, { ...lostB, active: false }])["utm_content"]).toBe(`${lostA.name}|${lostA.id}`);
  });
  it("does not touch sales that did not come from Meta or match no ad", () => {
    const email = { utm_source: "brevo", utm_content: "Anuncio Lost Next Step" };
    expect(completeAdTracking(email, ads)).toBe(email);
    const unknown = { utm_source: "FB", utm_content: "Some Other Creative" };
    expect(completeAdTracking(unknown, ads)).toBe(unknown);
    expect(completeAdTracking({}, ads)).toEqual({});
  });
  it("reads the ads through the Meta connection with both credentials", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      data: [{ id: escadinha.id, name: escadinha.name, effective_status: "ACTIVE", campaign, adset }],
    }), { status: 200 }));
    expect(await fetchAccountAds({ lovableKey: "test-only-gateway", connectionKey: "test-only-meta" }, "act_1", fetchImpl)).toEqual([escadinha]);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url.startsWith("https://connector-gateway.lovable.dev/meta_ads/v26.0/act_1/ads?")).toBe(true);
    expect(init.headers).toEqual({ Authorization: "Bearer test-only-gateway", "X-Connection-Api-Key": "test-only-meta" });
  });
  it("asks the other business manager's ad account unless META_AD_ACCOUNT_ID is set", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "test-only-gateway");
    vi.stubEnv("META_ADS_API_KEY", "test-only-meta");
    vi.stubEnv("META_AD_ACCOUNT_ID", "");
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const tracking = { utm_content: "Anuncio Lost Next Step" };
    await resolveAdTracking(tracking, fetchImpl);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain("/act_3717700385060527/ads?");
    vi.stubEnv("META_AD_ACCOUNT_ID", "act_custom");
    await resolveAdTracking(tracking, fetchImpl);
    expect(String(fetchImpl.mock.calls[1]?.[0])).toContain("/act_custom/ads?");
    vi.unstubAllEnvs();
  });
  it("keeps the sale's tracking when the lookup fails, so the sale is still sent", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "test-only-gateway");
    vi.stubEnv("META_ADS_API_KEY", "test-only-meta");
    const silent = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const tracking = { utm_content: "Anuncio Lost Next Step" };
    expect(await resolveAdTracking(tracking, vi.fn().mockRejectedValue(new Error("network down")))).toBe(tracking);
    expect(await resolveAdTracking(tracking, vi.fn().mockResolvedValue(new Response("denied", { status: 403 })))).toBe(tracking);
    silent.mockRestore();
    vi.unstubAllEnvs();
  });
});
