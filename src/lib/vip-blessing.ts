/**
 * In-app VIP Blessing Sanctuary: three print-ready collections sold from /vip-blessing.
 * Names, Mundpay ids, checkout keys and PDFs live here so the page, webhook and email never disagree.
 */
import { checkoutLink } from "@/lib/checkout-links";
import { fillStoredTracking } from "@/lib/stripe-attribution";
import { vendepayVipUrl } from "@/lib/vendepay-links";

export type VipKey = "vip147" | "vip197" | "vip297";

export interface VipPdf {
  title: string;
  pdf: string;
}

export interface VipTier {
  key: VipKey;
  usd: 147 | 197 | 297;
  name: string;
  badge?: string;
  featured?: boolean;
  img: string;
  /** Mundpay product id, plus the checkout id Mundpay may echo on the offer. */
  ids: readonly string[];
  /** Lower-case fragments that identify this collection when Mundpay sends a name. */
  nameHints: readonly string[];
  /** First file is the collection itself; later files are volumes this tier also includes. */
  files: readonly VipPdf[];
  deliverables: readonly string[];
}

export const VIP_UNLOCK_KEY = "mfs_vip_blessing_unlocked";
export const VIP_VSL_PROGRESS_KEY = "mfs_vip_blessing_vsl_progress";
export const VIP_REVEAL_SECONDS = 60;
export const VIP_VIDEO_SRC = "/media/videos/vip-blessing-vsl.mp4";
export const VIP_VIDEO_POSTER = "/media/vip/vip-blessing-poster.jpg";

const PDF_147: VipPdf = { title: "The 40-Day Breakthrough Sanctuary", pdf: "VIP-40-Day-Breakthrough-Sanctuary.pdf" };
const PDF_197: VipPdf = { title: "365-Day Royal Covenant & Family Vault", pdf: "VIP-365-Day-Royal-Covenant-Vault.pdf" };
const PDF_297: VipPdf = { title: "The Inner Circle — 1-Year VIP Blessing", pdf: "VIP-Inner-Circle-Legacy-Collection.pdf" };

export const VIP_TIERS: Record<VipKey, VipTier> = {
  vip147: {
    key: "vip147",
    usd: 147,
    name: "The 40-Day Breakthrough Sanctuary",
    img: "/media/vip/vip-147-cover.jpg",
    ids: ["99c37f99-4177-4e6a-a001-b37831ff28fb", "01a28f75-f2ff-7051-8b9c-b25310f60060"],
    nameHints: ["40-day breakthrough", "breakthrough sanctuary"],
    files: [PDF_147],
    deliverables: [
      "53-page print-ready PDF guide",
      "40 daily prayer decrees & lined journal pages",
      "4 spiritual pillars",
      "7 printable emergency scripture cards",
      "Morning & Evening Sacred Listening Guide",
    ],
  },
  vip197: {
    key: "vip197",
    usd: 197,
    name: "365-Day Royal Covenant & Family Vault",
    badge: "MOST POPULAR",
    featured: true,
    img: "/media/vip/vip-197-cover.jpg",
    ids: ["b43389fb-92d2-4e1c-9b74-8181ff28a1db", "01a28f76-ee92-723c-8e47-d06bc6b38cb1"],
    nameHints: ["365-day royal covenant", "royal covenant", "family vault"],
    files: [PDF_197, PDF_147],
    deliverables: [
      "104-page print-ready PDF vault with all 365 unique daily devotions (Jan 1–Dec 31)",
      "12-page Family & Home Decrees Workbook",
      "7-Day Peace, Wisdom & Stewardship Reset",
      "Printable Heirloom Family Covenant Certificate",
      "Plus includes the full 40-Day Breakthrough Sanctuary ($147) PDF",
    ],
  },
  vip297: {
    key: "vip297",
    usd: 297,
    name: "The Inner Circle — 1-Year VIP Blessing",
    badge: "VIP INNER CIRCLE",
    img: "/media/vip/vip-297-cover.jpg",
    ids: ["47b124b6-94ff-47b5-98a9-926f774f9059", "01a28f77-5855-70d5-960c-c198f36a0d08"],
    nameHints: ["inner circle", "1-year vip blessing", "legacy collection"],
    files: [PDF_297, PDF_197, PDF_147],
    deliverables: [
      "50-page print-ready Legacy Collection PDF",
      "12 Monthly Pastoral Blessing Letters",
      "15-page Legacy Family Prayer Book",
      "6 Printable 8×10 Scripture Wall Posters",
      "Numbered Lifetime Sanctuary VIP Pass Certificate",
      "Plus includes ALL 3 PDF volumes ($147 + $197 + $297)",
    ],
  },
};

export const VIP_TIER_LIST: readonly VipTier[] = [VIP_TIERS.vip147, VIP_TIERS.vip197, VIP_TIERS.vip297];

const VIP_KEYS = Object.keys(VIP_TIERS) as VipKey[];

/** Identify a VIP collection by Mundpay product/checkout id, then by name, then by unique price. */
export function vipForOffer(offer: { id?: string; sku?: string; name?: string; price?: number | string }): VipKey | undefined {
  const ids = [offer.id, offer.sku].filter((v): v is string => Boolean(v)).map((v) => v.trim().toLowerCase());
  if (ids.length) {
    const byId = VIP_KEYS.find((key) => VIP_TIERS[key].ids.some((id) => ids.includes(id)));
    if (byId) return byId;
  }
  const name = (offer.name ?? "").toLowerCase();
  if (name) {
    return VIP_KEYS.find((key) => VIP_TIERS[key].nameHints.some((hint) => name.includes(hint)));
  }
  const raw = typeof offer.price === "number" || typeof offer.price === "string" ? Number(offer.price) : 0;
  if (!Number.isFinite(raw) || raw <= 0) return undefined;
  const dollars = raw >= 1000 ? raw / 100 : raw;
  return vipForPrice(dollars);
}

export function vipForPrice(usd: number): VipKey | undefined {
  return VIP_KEYS.find((key) => VIP_TIERS[key].usd === Math.round(usd));
}

/** VendePay checkout URL with the visitor's campaign parameters forwarded, matching /offer. */
export function vipCheckoutHref(key: VipKey, search = ""): string {
  const base = vendepayVipUrl(key) ?? checkoutLink(key);
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  fillStoredTracking(params);
  params.delete("unlock");
  params.delete("plan");
  const query = params.toString();
  if (!query) return base;
  return `${base}${base.includes("?") ? "&" : "?"}${query}`;
}

export function vipUnlockedFromSearch(search: string): boolean {
  return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("unlock") === "1";
}
