import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { AUDIOS_FROM, DEVOTIONAL_AUDIOS, KIT_BONUSES, KIT_GUIDES, OFFER_KITS, kitLinksFor } from "./offer-kits";
import { productForOffer } from "./mundpay";
import { deliveryFilesFor, deliveryLinksFor } from "./mundpay-delivery";
import { faithScript, scriptName } from "./faith-script";
import { deliveryFor } from "./order-delivery";

describe("offer kits", () => {
  it.each(OFFER_KITS.map((k) => [k.mundpayName, k.amt, k.prayers] as const))(
    "Mundpay name %s is still recognised as the $%s kit with %i prayers",
    (name, amt, prayers) => {
      expect(productForOffer({ name, price: Number(amt) * 100, type: "principal" })).toEqual({ kind: "tier", count: prayers });
    },
  );
  it("the renamed $47 kit is not confused with the other $47 products", () => {
    const kit = OFFER_KITS.find((k) => k.amt === "47");
    expect(productForOffer({ name: kit?.mundpayName ?? "", price: 4700, type: "up_sell" })).toEqual({ kind: "tier", count: 120 });
  });
  it("every kit comes with three free bonus guides, and each file exists on the site", () => {
    expect(KIT_BONUSES).toHaveLength(3);
    for (const b of KIT_BONUSES) expect(existsSync(`public/media/ebooks/${b.pdf}`)).toBe(true);
  });
  it("the paid 7 Holy Seals study is not given away as a bonus", () => {
    expect(KIT_BONUSES.map((b) => b.pdf)).not.toContain("The-7-Holy-Seals-Family-Prayer-Study.pdf");
  });
});

describe("free bonus delivery", () => {
  it("the Sanctuary pass has matching email and order-confirmation delivery", () => {
    expect(deliveryFilesFor([{ kind: "upsell", key: "journey" }])).toEqual([{ title: "Sanctuary VIP Lifetime Pass", pdf: "Faith-Daily-Sanctuary-Devotional.pdf", bonus: false }]);
    expect(deliveryFor("journey")).toEqual({ title: "Sanctuary VIP Lifetime Pass", pdf: "Faith-Daily-Sanctuary-Devotional.pdf" });
  });
  const bonusPdfs = KIT_BONUSES.map((b) => b.pdf);
  it.each([60, 120, 180, 240] as const)("a %i-prayer kit is emailed with every free bonus", (count) => {
    const pdfs = deliveryFilesFor([{ kind: "tier", count }]).map((f) => f.pdf);
    expect(pdfs[0]).toBe(`The-${count}-Sacred-Prayers-Archangel-Michael.pdf`);
    expect(pdfs.slice(-bonusPdfs.length)).toEqual(bonusPdfs);
  });
  it("an upsell bought alone does not get the bonus", () => {
    expect(deliveryFilesFor([{ kind: "upsell", key: "protection" }]).map((f) => f.pdf)).toEqual(["The-7-Holy-Seals-Family-Prayer-Study.pdf"]);
  });
  it("a kit with an order bump delivers kit, bump and each bonus once", () => {
    const pdfs = deliveryFilesFor([{ kind: "tier", count: 180 }, { kind: "upsell", key: "protection" }]).map((f) => f.pdf);
    // kit + bump + Blueprint + family guide + 3 bonuses
    expect(pdfs).toHaveLength(7);
    expect(new Set(pdfs).size).toBe(7);
  });
  it.each(["27", "47", "77", "100"])("the $%s confirmation page offers every bonus download", (item) => {
    expect(deliveryFor(item).bonuses?.map((b) => b.pdf)).toEqual(bonusPdfs);
  });
  it("the upsell confirmation pages do not offer the bonus", () => {
    expect(deliveryFor("activation").bonuses).toBeUndefined();
    expect(deliveryFor("protection").bonuses).toBeUndefined();
  });
});

describe("prayers promised by each kit", () => {
  interface Reader { getTierInfo: (seed: string) => { count: number; filename: string; prayers: { body: string }[] } }
  const reader = {} as Reader;
  new Function("window", readFileSync("public/media/prayers-data.js", "utf8"))(reader);

  it.each([["27", 60], ["47", 120], ["77", 180], ["100", 240]] as const)("the $%s kit promises %i prayers", (amt, prayers) => {
    expect(OFFER_KITS.find((k) => k.amt === amt)?.prayers).toBe(prayers);
  });
  it.each(OFFER_KITS.map((k) => [k.amt, k.prayers] as const))("the $%s kit really delivers its %i prayers, in the app and as a file", (amt, prayers) => {
    const tier = reader.getTierInfo(amt);
    expect(tier.prayers).toHaveLength(prayers);
    expect(new Set(tier.prayers.map((p) => p.body)).size).toBe(prayers);
    expect(existsSync(`public/media/ebooks/${tier.filename}`)).toBe(true);
    expect(deliveryFor(amt).pdf).toBe(tier.filename);
    expect(deliveryFilesFor([{ kind: "tier", count: prayers }])[0]?.pdf).toBe(tier.filename);
  });
});

describe("what each offer card lists", () => {
  it.each([
    ["27", ["Faith & Abundance Blueprint – biblical study guide (PDF)", "Members area access"]],
    ["47", ["Everything in Seed of Faith", "7 daily devotional prayer audios (MP3)"]],
    ["77", ["Everything in Roots of Faith", "Guided family reflection material"]],
    ["100", ["Everything in Harvest of Faith", "Full devotional collection for the family"]],
  ] as const)("the $%s card shows the wording the owner chose", async (amt, lines) => {
    const { kitLines } = await import("@/components/offer/KitCard");
    const kit = OFFER_KITS.find((k) => k.amt === amt);
    expect(kit && kitLines(kit)).toEqual(lines);
  });
});

describe("items promised on the offer cards are delivered", () => {
  const BLUEPRINT = "Faith-and-Abundance-Blueprint.pdf";
  const REFLECTION = "Family-Reflection-Guide.pdf";
  const COLLECTION = "Family-Devotional-Collection.pdf";
  const emailed = (count: 60 | 120 | 180 | 240) => deliveryFilesFor([{ kind: "tier", count }]).map((f) => f.pdf);
  const pages = (count: 60 | 120 | 180 | 240) => deliveryLinksFor([{ kind: "tier", count }], "Laura Smith").map((l) => l.path);

  it("every guide and audio file exists on the site", () => {
    for (const g of KIT_GUIDES) expect(existsSync(`public/media/ebooks/${g.pdf}`)).toBe(true);
    expect(DEVOTIONAL_AUDIOS).toHaveLength(7);
    for (const a of DEVOTIONAL_AUDIOS) expect(existsSync(`public/media/audio/${a.file}`)).toBe(true);
  });
  it("the Blueprint really has more than 200 pages", () => {
    const pdf = readFileSync(`public/media/ebooks/${BLUEPRINT}`, "latin1");
    expect((pdf.match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length).toBeGreaterThan(200);
  });
  it.each([60, 120, 180, 240] as const)("the %i-prayer kit is emailed the Blueprint and the personal Script", (count) => {
    expect(emailed(count)).toContain(BLUEPRINT);
    expect(pages(count)).toContain("/my-script?name=Laura");
  });
  it("the 7 prayer audios come with the $47 kit and above, not with the $27 kit", () => {
    expect(AUDIOS_FROM).toBe(120);
    expect(pages(60)).not.toContain("/prayer-audios");
    for (const count of [120, 180, 240] as const) expect(pages(count)).toContain("/prayer-audios");
  });
  it("the family reflection guide comes with the $77 kit and above", () => {
    for (const count of [60, 120] as const) expect(emailed(count)).not.toContain(REFLECTION);
    for (const count of [180, 240] as const) expect(emailed(count)).toContain(REFLECTION);
  });
  it("the family devotional collection comes only with the $100 kit", () => {
    for (const count of [60, 120, 180] as const) expect(emailed(count)).not.toContain(COLLECTION);
    expect(emailed(240)).toContain(COLLECTION);
  });
  it("an upsell bought alone gets none of the kit items", () => {
    expect(deliveryFilesFor([{ kind: "upsell", key: "activation" }]).map((f) => f.pdf)).toEqual(["90-Day-Faith-Activation-Plan.pdf"]);
    expect(deliveryLinksFor([{ kind: "upsell", key: "activation" }], "Laura")).toEqual([]);
  });
  it.each([["27", 1, 1], ["47", 1, 2], ["77", 2, 2], ["100", 3, 2]] as const)("the $%s confirmation page offers %i guides and %i pages", (item, guides, links) => {
    expect(deliveryFor(item).guides).toHaveLength(guides);
    expect(deliveryFor(item).links).toHaveLength(links);
  });
  it("the Script uses only the buyer's first name and ignores anything that is not a name", () => {
    expect(scriptName("laura smith")).toBe("Laura");
    expect(scriptName("<script>alert(1)</script>")).not.toMatch(/[<>()/]/);
    expect(scriptName(undefined)).toBe("");
    expect(kitLinksFor(60, "")[0]?.path).toBe("/my-script");
    expect(faithScript("Laura")[0]?.lines[0]).toContain("I, Laura, am a child of God");
    expect(faithScript("")[0]?.lines[0]).toContain("I, Beloved, am a child of God");
  });
});
