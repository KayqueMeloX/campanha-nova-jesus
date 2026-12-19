import type { MundpayProduct } from "@/lib/mundpay";
import { KIT_BONUSES, OFFER_KITS, kitGuidesFor, kitLinksFor, type KitLink } from "@/lib/offer-kits";
import { pdfFileFor, type PrayerCount } from "@/lib/prayer-tiers";
import { UPSELL_NAMES, UPSELL_PDFS } from "@/lib/whop-webhook";
import { ORDER_BUMPS } from "@/lib/order-bumps";
import { VIP_TIERS } from "@/lib/vip-blessing";

const TIER_TITLES: Record<PrayerCount, string> = {
  60: OFFER_KITS.find((kit) => kit.prayers === 60)?.title ?? "Seed of Faith",
  120: OFFER_KITS.find((kit) => kit.prayers === 120)?.title ?? "Roots of Faith",
  180: OFFER_KITS.find((kit) => kit.prayers === 180)?.title ?? "Harvest of Faith",
  240: OFFER_KITS.find((kit) => kit.prayers === 240)?.title ?? "Legacy of Faith",
};

export interface DeliveryFile { title: string; pdf: string; /** False for a product named in the email subject, true for a guide or bonus that comes with it. */ bonus: boolean }

/** Name of a purchased product, as written in the email subject and sent to UTMify. */
export function productLabel(p: MundpayProduct): string {
  if (p.kind === "tier") return TIER_TITLES[p.count];
  if (p.kind === "bump") return ORDER_BUMPS[p.key].name;
  if (p.kind === "vip") return VIP_TIERS[p.key].name;
  return UPSELL_NAMES[p.key];
}

function mainFile(p: MundpayProduct): DeliveryFile {
  if (p.kind === "tier") return { title: `Your ${p.count} Sacred Prayers`, pdf: pdfFileFor(p.count), bonus: false };
  if (p.kind === "bump") return { title: ORDER_BUMPS[p.key].name, pdf: ORDER_BUMPS[p.key].pdf, bonus: false };
  if (p.kind === "vip") {
    const main = VIP_TIERS[p.key].files[0]!;
    return { title: main.title, pdf: main.pdf, bonus: false };
  }
  return { title: UPSELL_NAMES[p.key], pdf: UPSELL_PDFS[p.key], bonus: false };
}

/**
 * Files emailed for a paid order: one per product, plus, whenever a front-offer kit is in
 * the order, the guides that kit includes and the free bonus guides. Duplicated PDFs are sent once.
 */
export function deliveryFilesFor(products: readonly MundpayProduct[]): DeliveryFile[] {
  const files: DeliveryFile[] = products.map(mainFile);
  for (const p of products) {
    if (p.kind === "tier") for (const g of kitGuidesFor(p.count)) files.push({ title: g.title, pdf: g.pdf, bonus: true });
    if (p.kind === "vip") {
      for (const extra of VIP_TIERS[p.key].files.slice(1)) files.push({ title: extra.title, pdf: extra.pdf, bonus: true });
    }
  }
  if (products.some((p) => p.kind === "tier")) {
    for (const b of KIT_BONUSES) files.push({ title: `Free Bonus: ${b.title}`, pdf: b.pdf, bonus: true });
  }
  return files.filter((f, i, all) => all.findIndex((o) => o.pdf === f.pdf) === i);
}

/** Pages emailed for a paid order: the kit pages (personal Script, prayer audios) of the largest kit bought, then the audio page of each order bump. */
export function deliveryLinksFor(products: readonly MundpayProduct[], buyerName?: string): KitLink[] {
  const counts = products.flatMap((p) => (p.kind === "tier" ? [p.count] : []));
  const kitLinks = counts.length === 0 ? [] : kitLinksFor(counts.reduce((a, b) => (b > a ? b : a)), buyerName);
  const bumpLinks = products.flatMap((p) => (p.kind === "bump" ? [ORDER_BUMPS[p.key].audioPage] : []));
  return [...kitLinks, ...bumpLinks];
}
