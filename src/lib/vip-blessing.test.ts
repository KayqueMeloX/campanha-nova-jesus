import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { checkoutLink, UPSELL_VALUES } from "./checkout-links";
import { productForOffer, productsForPaidSale, metaEventForProducts } from "./mundpay";
import { deliveryFilesFor, productLabel } from "./mundpay-delivery";
import { recoveryCheckout } from "./mundpay-recovery";
import { VIP_TIERS, vipCheckoutHref, vipForOffer, vipUnlockedFromSearch } from "./vip-blessing";

const SALE = { orderId: "o", status: "refused" as const, email: "a@b.test", name: "A", phone: "", currency: "USD", tracking: { utm_source: "FB" } };

describe("VIP Blessing Sanctuary catalog", () => {
  it.each([
    ["vip147", 147, "99c37f99-4177-4e6a-a001-b37831ff28fb", "https://checkout.mundpay.com/01a28f75-f2ff-7051-8b9c-b25310f60060"],
    ["vip197", 197, "b43389fb-92d2-4e1c-9b74-8181ff28a1db", "https://checkout.mundpay.com/01a28f76-ee92-723c-8e47-d06bc6b38cb1"],
    ["vip297", 297, "47b124b6-94ff-47b5-98a9-926f774f9059", "https://checkout.mundpay.com/01a28f77-5855-70d5-960c-c198f36a0d08"],
  ] as const)("maps %s independently by id, price and checkout", (key, usd, id, checkout) => {
    expect(VIP_TIERS[key].usd).toBe(usd);
    expect(VIP_TIERS[key].ids).toContain(id);
    expect(checkoutLink(key)).toBe(checkout);
    expect(UPSELL_VALUES[key]).toBe(usd);
    expect(productForOffer({ id, price: usd * 100, type: "principal" })).toEqual({ kind: "vip", key });
    expect(productForOffer({ price: usd * 100, type: "principal" })).toEqual({ kind: "vip", key });
    expect(productsForPaidSale({ offers: [], amount: usd })).toEqual([{ kind: "vip", key }]);
  });

  it("identifies each collection by name before the Sanctuary lifetime pass", () => {
    expect(productForOffer({ name: "The 40-Day Breakthrough Sanctuary", price: 14700 })).toEqual({ kind: "vip", key: "vip147" });
    expect(productForOffer({ name: "365-Day Royal Covenant & Family Vault", price: 19700 })).toEqual({ kind: "vip", key: "vip197" });
    expect(productForOffer({ name: "The Inner Circle — 1-Year VIP Blessing", price: 29700 })).toEqual({ kind: "vip", key: "vip297" });
    expect(productForOffer({ name: "Sanctuary VIP Lifetime Pass", price: 3700 })).toEqual({ kind: "upsell", key: "journey" });
    expect(vipForOffer({ name: "Sanctuary VIP Lifetime Pass", price: 3700 })).toBeUndefined();
  });

  it("emails every PDF the purchased tier includes", () => {
    expect(deliveryFilesFor([{ kind: "vip", key: "vip147" }]).map((f) => f.pdf)).toEqual(["VIP-40-Day-Breakthrough-Sanctuary.pdf"]);
    expect(deliveryFilesFor([{ kind: "vip", key: "vip197" }]).map((f) => f.pdf)).toEqual([
      "VIP-365-Day-Royal-Covenant-Vault.pdf",
      "VIP-40-Day-Breakthrough-Sanctuary.pdf",
    ]);
    expect(deliveryFilesFor([{ kind: "vip", key: "vip297" }]).map((f) => f.pdf)).toEqual([
      "VIP-Inner-Circle-Legacy-Collection.pdf",
      "VIP-365-Day-Royal-Covenant-Vault.pdf",
      "VIP-40-Day-Breakthrough-Sanctuary.pdf",
    ]);
    expect(productLabel({ kind: "vip", key: "vip197" })).toBe("365-Day Royal Covenant & Family Vault");
  });

  it("reports a VIP sale as UpsellPurchase and recovers to its own checkout", () => {
    const offers = [{ name: VIP_TIERS.vip147.name, price: 14700, type: "principal" }];
    expect(metaEventForProducts(productsForPaidSale({ offers, amount: 147 }), offers)).toBe("UpsellPurchase");
    const checkout = recoveryCheckout({ ...SALE, amount: 147, offers });
    expect(checkout).toContain("01a28f75-f2ff-7051-8b9c-b25310f60060");
    expect(checkout).toContain("utm_source=FB");
  });

  it("forwards campaign parameters onto the VendePay checkout", () => {
    const href = vipCheckoutHref("vip197", "?utm_source=FB&utm_content=creative%7C123&fbclid=click&unlock=1");
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe("https://checkout.vendepay.com.br/c/446cc8d6-a551-47f0-8009-1b75951ce64c");
    expect(url.searchParams.get("utm_source")).toBe("FB");
    expect(url.searchParams.get("utm_content")).toBe("creative|123");
    expect(url.searchParams.get("fbclid")).toBe("click");
    expect(url.searchParams.get("unlock")).toBeNull();
  });

  it("sends each VIP collection to its own VendePay checkout", () => {
    expect(new URL(vipCheckoutHref("vip147")).origin + new URL(vipCheckoutHref("vip147")).pathname).toBe(
      "https://checkout.vendepay.com.br/c/43d33fbe-ab76-499b-82da-5b23b0daf498",
    );
    expect(new URL(vipCheckoutHref("vip197")).origin + new URL(vipCheckoutHref("vip197")).pathname).toBe(
      "https://checkout.vendepay.com.br/c/446cc8d6-a551-47f0-8009-1b75951ce64c",
    );
    expect(new URL(vipCheckoutHref("vip297")).origin + new URL(vipCheckoutHref("vip297")).pathname).toBe(
      "https://checkout.vendepay.com.br/c/a313e399-c813-47c5-ac75-2c20ba72a612",
    );
  });

  it("treats ?unlock=1 as a preview unlock", () => {
    expect(vipUnlockedFromSearch("?unlock=1")).toBe(true);
    expect(vipUnlockedFromSearch("?utm_source=FB")).toBe(false);
  });

  it("ships the covers, PDFs, VSL and buyer-app CTA", () => {
    expect(existsSync("public/media/vip/vip-147-cover.jpg")).toBe(true);
    expect(existsSync("public/media/vip/vip-197-cover.jpg")).toBe(true);
    expect(existsSync("public/media/vip/vip-297-cover.jpg")).toBe(true);
    expect(existsSync("public/media/videos/vip-blessing-vsl.mp4")).toBe(true);
    for (const tier of Object.values(VIP_TIERS)) {
      for (const file of tier.files) expect(existsSync(`public/media/ebooks/${file.pdf}`)).toBe(true);
    }
    for (const page of ["public/faith-app.html", "public/app.html", "public/membros.html", "public/membros/index.html"]) {
      expect(readFileSync(page, "utf8")).toContain("/media/vip-app-cta.js");
    }
    const cta = readFileSync("public/media/vip-app-cta.js", "utf8");
    expect(cta).toContain("/vip-blessing");
    expect(cta).toContain("window.top.location.href");
    expect(cta).toContain("document.body.insertBefore");
    expect(cta).toContain("mfs-vip-blessing-host");
  });
});
