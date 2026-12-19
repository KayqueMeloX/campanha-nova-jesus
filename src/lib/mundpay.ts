import type { PrayerCount } from "@/lib/prayer-tiers";
import type { UpsellKey } from "@/lib/whop-webhook";
import { bumpForName, bumpForPrice, ORDER_BUMPS, type BumpKey } from "@/lib/order-bumps";
import { vipForOffer, vipForPrice, type VipKey } from "@/lib/vip-blessing";

/** What the buyer receives for a Mundpay offer. */
export type MundpayProduct = { kind: "tier"; count: PrayerCount } | { kind: "upsell"; key: UpsellKey } | { kind: "bump"; key: BumpKey } | { kind: "vip"; key: VipKey };

export interface MundpayOffer { id?: string; name?: string; price?: number | string; type?: string; sku?: string }
export interface MundpaySale {
  orderId: string; status: string; email: string; name: string; phone: string;
  amount: number; currency: string; offers: MundpayOffer[]; tracking: Record<string, string>;
  /** Browser signals for Meta matching, present only when Mundpay sends them. */
  client?: MundpayClientSignals;
}
export interface MundpayClientSignals { ip?: string; userAgent?: string; fbp?: string; fbc?: string; country?: string }

const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
function pick(max: number, ...values: unknown[]): string | undefined {
  const found = values.find((v): v is string => typeof v === "string" && v.trim() !== "");
  return found?.trim().slice(0, max);
}

/** Reads optional browser signals from wherever Mundpay may place them; absent fields are simply omitted. */
export function clientSignals(data: Record<string, unknown>): MundpayClientSignals {
  const customer = asRecord(data["customer"]);
  const tracking = asRecord(data["tracking"]);
  const meta = asRecord(data["metadata"]);
  const address = asRecord(customer["address"] ?? data["address"]);
  const out: MundpayClientSignals = {};
  const ip = pick(64, data["ip"], data["client_ip"], data["ip_address"], customer["ip"], customer["ip_address"], meta["ip"], tracking["ip"]);
  const userAgent = pick(600, data["user_agent"], data["client_user_agent"], customer["user_agent"], meta["user_agent"], tracking["user_agent"]);
  const fbp = pick(200, tracking["fbp"], tracking["_fbp"], meta["fbp"], meta["_fbp"], data["fbp"]);
  const fbclid = pick(500, tracking["fbclid"], meta["fbclid"], data["fbclid"]);
  // Meta's click id format; built from the ad click when Mundpay returns only the fbclid.
  const fbc = pick(600, tracking["fbc"], tracking["_fbc"], meta["fbc"], meta["_fbc"], data["fbc"]) ?? (fbclid ? `fb.1.${Date.now()}.${fbclid}` : undefined);
  const country = pick(2, customer["country"], address["country"], data["country"]);
  if (ip) out.ip = ip;
  if (userAgent) out.userAgent = userAgent;
  if (fbp) out.fbp = fbp;
  if (fbc) out.fbc = fbc;
  if (country && /^[A-Za-z]{2}$/.test(country)) out.country = country.toLowerCase();
  return out;
}

/**
 * Converts a Mundpay amount to US dollars. Mundpay documents cents, but a value
 * below 1000 cannot be cents for this catalog (cheapest offer is 1200 cents), so it is
 * read as dollars; this keeps "12" and "1200" both as $12.
 */
export function toUsd(raw: unknown): number {
  const n = Number(raw ?? 0);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n < 1000 ? n : n / 100;
}

/** Every status Mundpay (or its variants) uses for a successfully paid order. */
const PAID_STATUSES = new Set(["paid", "approved", "completed", "complete", "authorized", "succeeded", "success", "confirmed"]);
export function isPaidStatus(status: string): boolean {
  return PAID_STATUSES.has(status.trim().toLowerCase());
}

/** Line-item arrays Mundpay (or a variant payload) may use for the main product and order bumps. */
const LINE_ITEM_KEYS = ["offers", "items", "products", "order_bumps", "bumps", "cart", "plan", "product"] as const;

function offerPrice(value: unknown): number | string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") return value;
  return undefined;
}

/** Turns one Mundpay line item, or a nested product/plan object, into an offer. */
function offersFromValue(value: unknown): MundpayOffer[] {
  if (typeof value === "string" && value.trim()) return [{ name: value.trim() }];
  if (Array.isArray(value)) return value.flatMap(offersFromValue);
  if (!value || typeof value !== "object") return [];
  const rec = value as Record<string, unknown>;
  for (const nestedKey of ["items", "offers", "products", "order_bumps", "bumps"] as const) {
    if (Array.isArray(rec[nestedKey])) return offersFromValue(rec[nestedKey]);
  }
  const nested = asRecord(rec["product"] ?? rec["offer"] ?? rec["plan"]);
  const name = pick(500, rec["name"], rec["title"], rec["product_name"], rec["offer_name"], nested["name"], nested["title"]);
  const price = offerPrice(rec["price"] ?? rec["amount"] ?? rec["unit_price"] ?? rec["value"] ?? rec["total"] ?? nested["price"] ?? nested["amount"]);
  const type = pick(40, rec["type"], rec["role"], rec["offer_type"]);
  const id = pick(100, rec["id"], nested["id"]);
  const sku = pick(100, rec["sku"], nested["sku"]);
  if (!name && price === undefined && !type) return [];
  const offer: MundpayOffer = {};
  if (id) offer.id = id;
  if (name) offer.name = name;
  if (price !== undefined) offer.price = price;
  if (type) offer.type = type;
  if (sku) offer.sku = sku;
  return [offer];
}

/** Collects every line item Mundpay may have placed on the sale, without dropping the main product or a bump. */
function collectOffers(...sources: Record<string, unknown>[]): MundpayOffer[] {
  const out: MundpayOffer[] = [];
  const seen = new Set<string>();
  for (const source of sources) {
    for (const key of LINE_ITEM_KEYS) {
      for (const offer of offersFromValue(source[key])) {
        const stamp = `${offer.id ?? ""}|${offer.name ?? ""}|${String(offer.price ?? "")}|${offer.type ?? ""}`;
        if (seen.has(stamp)) continue;
        seen.add(stamp);
        out.push(offer);
      }
    }
  }
  return out;
}

/** Normalises the Mundpay sales webhook JSON. */
export function parseMundpaySale(body: unknown): MundpaySale {
  const b = (body ?? {}) as Record<string, unknown>;
  const data = (b["data"] && typeof b["data"] === "object" ? b["data"] : b) as Record<string, unknown>;
  const customer = (data["customer"] || {}) as Record<string, unknown>;
  const trackingRaw = (data["tracking"] || {}) as Record<string, unknown>;
  const tracking: Record<string, string> = {};
  for (const [k, v] of Object.entries(trackingRaw)) {
    if (typeof v === "number" || typeof v === "boolean") tracking[k] = String(v);
    else if (typeof v === "string" && v) tracking[k] = v;
  }
  return {
    orderId: String(data["id"] ?? ""),
    status: String(data["status"] || data["event_type"] || b["event"] || "").replace(/^order\./, "").trim().toLowerCase(),
    email: String(customer["email"] ?? "").trim().toLowerCase(),
    name: String(customer["name"] ?? "").trim() || "Blessed Friend",
    phone: String(customer["phone"] ?? ""),
    amount: toUsd(data["amount"]),
    currency: String(data["currency"] ?? "USD").toUpperCase(),
    offers: collectOffers(data, b),
    tracking,
    client: clientSignals(data),
  };
}

const TIER_BY_PRICE: Record<number, PrayerCount> = { 27: 60, 47: 120, 77: 180, 100: 240 };
/** Bump sets whose kit totals match no single catalog price: Psalm 91, Family Blessing, or both. */
const COMBO_BUMP_SETS: readonly (readonly BumpKey[])[] = [
  ["psalm91", "familyBlessing"],
  ["psalm91"],
  ["familyBlessing"],
];
const bumpProduct = (key: BumpKey): MundpayProduct => ({ kind: "bump", key });
/** Counts printed in product names: the current ones, plus the names used before the kits were enlarged. */
const TIER_BY_NAMED_COUNT: Record<number, PrayerCount> = { 20: 60, 40: 120, 80: 240, 120: 120, 180: 180, 240: 240 };

/** Prayers delivered for a product named "<n> Sacred Prayers", so an old name still gets today's larger guide. */
function tierForNamedCount(n: number, usd: number): PrayerCount | undefined {
  // "60" was the $77 kit before the enlargement and is the $27 kit now; only the price tells them apart.
  if (n === 60) return usd === 77 ? 180 : 60;
  return TIER_BY_NAMED_COUNT[n];
}

/**
 * Identifies the product. Product names win over price, because the $47 tier,
 * the $47 activation downsell and the $47 Holy Seals share a price.
 */
export function productForOffer(offer: MundpayOffer): MundpayProduct | null {
  const usd = Math.round(toUsd(offer.price));
  const name = (offer.name ?? "").toLowerCase();
  // Order bumps first: their names are unique, and their copy may mention words other products are matched by.
  const bump = bumpForName(name);
  if (bump) return { kind: "bump", key: bump };
  // VIP collections before the Sanctuary lifetime pass: "Breakthrough Sanctuary" contains "sanctuary".
  const vip = vipForOffer({
    ...(offer.id ? { id: offer.id } : {}),
    ...(offer.sku ? { sku: offer.sku } : {}),
    ...(offer.name ? { name: offer.name } : {}),
    ...(usd ? { price: usd } : offer.price !== undefined ? { price: offer.price } : {}),
  });
  if (vip) return { kind: "vip", key: vip };
  if (name.includes("sanctuary") || name.includes("lifetime pass")) return { kind: "upsell", key: "journey" };
  if (name.includes("seal") || name.includes("protection")) return { kind: "upsell", key: "protection" };
  if (name.includes("activation")) {
    if (usd === 97) return { kind: "upsell", key: "activation" };
    return { kind: "upsell", key: "activationDiscount" };
  }
  if (name.includes("journey")) return { kind: "upsell", key: "journey" };
  const named = name.match(/(\d{2,3})\s+sacred\s+prayers/);
  const namedCount = named ? tierForNamedCount(Number(named[1]), usd) : undefined;
  if (namedCount) return { kind: "tier", count: namedCount };
  // Exact current kit names are a fallback only when Mundpay omits the price.
  if (usd === 0) {
    switch (name.trim()) {
      case "seed of faith": return { kind: "tier", count: 60 };
      case "roots of faith": return { kind: "tier", count: 120 };
      case "harvest of faith": return { kind: "tier", count: 180 };
      case "legacy of faith": return { kind: "tier", count: 240 };
    }
  }
  // No recognisable name: fall back to the offer role and price.
  if (usd === 37) return { kind: "upsell", key: "journey" };
  const vipByPrice = vipForPrice(usd);
  if (vipByPrice) return { kind: "vip", key: vipByPrice };
  const bumpByPrice = bumpForPrice(usd);
  if (bumpByPrice) return { kind: "bump", key: bumpByPrice };
  if (offer.type === "up_sell" && usd === 97) return { kind: "upsell", key: "activation" };
  if (offer.type === "down_sell" && usd === 47) return { kind: "upsell", key: "activationDiscount" };
  if (offer.type === "up_sell" && usd === 47) return { kind: "upsell", key: "protection" };
  const count = TIER_BY_PRICE[usd];
  return count ? { kind: "tier", count } : null;
}

/** Every distinct product bought in one order (main offer plus order bumps). */
export function productsForSale(offers: MundpayOffer[]): MundpayProduct[] {
  const seen = new Set<string>();
  const out: MundpayProduct[] = [];
  for (const offer of offers) {
    const p = productForOffer(offer);
    if (!p) continue;
    const key = p.kind === "tier" ? `tier-${p.count}` : `${p.kind}-${p.key}`;
    if (!seen.has(key)) { seen.add(key); out.push(p); }
  }
  return out;
}

const UPSELL_TYPES = new Set(["up_sell", "down_sell", "upsell", "downsell"]);
const UPSELL_WORDS = ["activation", "journey", "sanctuary", "lifetime pass", "protection", "seal"] as const;
const KIT_NAME = /\b(?:seed|roots|harvest|legacy) of faith\b|\d{2,3}\s+sacred\s+prayers/;

/** A front kit identified by what the offer is called, not by what it costs. */
function isKitByName(offer: MundpayOffer): boolean {
  return KIT_NAME.test((offer.name ?? "").toLowerCase()) && productForOffer(offer)?.kind === "tier";
}
/** An offer Mundpay marks as an upsell/downsell, or whose name is an upsell's. Order bumps never count. */
function looksLikeUpsell(offer: MundpayOffer): boolean {
  if (productForOffer(offer)?.kind === "bump") return false;
  const name = (offer.name ?? "").toLowerCase();
  return UPSELL_TYPES.has((offer.type ?? "").trim().toLowerCase()) || UPSELL_WORDS.some((word) => name.includes(word));
}

/**
 * Meta event for a paid order: Purchase only when a front kit was bought, so upsell payments
 * (and a bump bought alone) are not counted as new sales. An unrecognised order stays a Purchase.
 * Name and role beat price: when no offer is a kit by name and one is an upsell by role or name,
 * the order is an UpsellPurchase even if its price (or the order total) equals a kit's price.
 */
export function metaEventForProducts(products: readonly MundpayProduct[], offers: readonly MundpayOffer[] = []): "Purchase" | "UpsellPurchase" {
  if (products.length > 0 && !products.some((p) => p.kind === "tier")) return "UpsellPurchase";
  if (offers.some(isKitByName)) return "Purchase";
  return offers.some(looksLikeUpsell) ? "UpsellPurchase" : "Purchase";
}

function comboForAmount(amount: number): { count: PrayerCount; bumps: readonly BumpKey[] } | undefined {
  const usd = Math.round(amount);
  for (const bumps of COMBO_BUMP_SETS) {
    const extra = bumps.reduce((sum, key) => sum + ORDER_BUMPS[key].usd, 0);
    const count = TIER_BY_PRICE[usd - extra];
    if (count) return { count, bumps };
  }
  return undefined;
}

/**
 * When the charged total is a kit plus one or both order bumps, keep every product
 * even if Mundpay omitted or failed to name one of the line items.
 */
function withComboProducts(found: MundpayProduct[], amount: number): MundpayProduct[] {
  const combo = comboForAmount(amount);
  if (!combo) return found;
  const onlyComboBumps = found.length > 0 && found.every((p) => p.kind === "bump" && combo.bumps.includes(p.key));
  if (found.length === 0 || onlyComboBumps) return [{ kind: "tier", count: combo.count }, ...combo.bumps.map(bumpProduct)];
  const hasKit = found.some((p) => p.kind === "tier" && p.count === combo.count);
  if (!hasKit) return found;
  const missing = combo.bumps.filter((key) => !found.some((p) => p.kind === "bump" && p.key === key));
  return missing.length ? [...found, ...missing.map(bumpProduct)] : found;
}

/**
 * Products for a paid sale, never empty when the total matches a known price:
 * when no offer is recognised, the order total picks the tier so the sale is not dropped.
 * Combo totals restore the kit and the matching order bump (or both bumps) together.
 */
export function productsForPaidSale(sale: Pick<MundpaySale, "offers" | "amount">): MundpayProduct[] {
  const found = withComboProducts(productsForSale(sale.offers), sale.amount);
  if (found.length > 0) return found;
  const byTotal = productForOffer({ price: Math.round(sale.amount * 100) });
  return byTotal ? [byTotal] : [];
}
