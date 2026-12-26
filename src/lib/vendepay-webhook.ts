import type { MundpayProduct } from "@/lib/mundpay";
import { bumpForName, bumpForPrice, ORDER_BUMPS, type BumpKey } from "@/lib/order-bumps";
import type { PrayerCount } from "@/lib/prayer-tiers";
import {
  VENDEPAY_FRONT_LINKS,
  VENDEPAY_UPSELL_LINKS,
  VENDEPAY_VIP_LINKS,
} from "@/lib/vendepay-links";
import { vipForOffer } from "@/lib/vip-blessing";

/**
 * VendePay webhook helpers.
 * Signatures follow the hosted-checkout HMAC: sha256=<hex> of the raw body, or
 * t=<unix>,v1=<hex> of "<t>.<raw body>". A matching ?token= / x-webhook-token is
 * also accepted when VENDEPAY_WEBHOOK_SECRET is configured.
 */

export type VendePayKind =
  | "paid"
  | "waiting_payment"
  | "refused"
  | "refunded"
  | "chargedback"
  | "abandoned"
  | "test"
  | "other";

export interface VendePayOrder {
  event: string;
  kind: VendePayKind;
  id?: string | undefined;
  status?: string | undefined;
  email?: string | undefined;
  name?: string | undefined;
  phone?: string | undefined;
  amount: number;
  currency: string;
  products: MundpayProduct[];
  tracking: Record<string, string>;
  livemode?: boolean | undefined;
}

export interface VendePayCatalogItem {
  product: MundpayProduct;
  usd: number;
  ids: readonly string[];
  names: readonly string[];
}

function checkoutCode(url: string): string {
  const parts = url.split("/c/");
  return (parts[1] ?? "").trim().toLowerCase();
}

/** All 13 VendePay products, keyed by product UUID and hosted checkout code. */
export const VENDEPAY_CATALOG: readonly VendePayCatalogItem[] = [
  {
    product: { kind: "tier", count: 60 },
    usd: 27,
    ids: ["673458ad-6650-4877-b402-090b5134fc03", checkoutCode(VENDEPAY_FRONT_LINKS["27"])],
    names: ["seed of faith"],
  },
  {
    product: { kind: "tier", count: 120 },
    usd: 47,
    ids: ["c4709017-5b11-4fdf-aa03-65a670b91268", checkoutCode(VENDEPAY_FRONT_LINKS["47"])],
    names: ["roots of faith"],
  },
  {
    product: { kind: "tier", count: 180 },
    usd: 77,
    ids: ["6be228b9-3385-41f6-bc98-824bf36ecef8", checkoutCode(VENDEPAY_FRONT_LINKS["77"])],
    names: ["harvest of faith"],
  },
  {
    product: { kind: "tier", count: 240 },
    usd: 100,
    ids: ["2eb2493a-717f-410c-ba6c-cf004df03615", checkoutCode(VENDEPAY_FRONT_LINKS["100"])],
    names: ["legacy of faith"],
  },
  {
    product: { kind: "bump", key: "psalm91" },
    usd: 17,
    ids: ["d6fbe99f-1e91-49e0-b9fa-432a92a6b758", "620511e4-b1c5-4b9a-8194-afe466358839"],
    names: ["psalm 91 divine shield"],
  },
  {
    product: { kind: "bump", key: "familyBlessing" },
    usd: 12,
    ids: ["054958dc-7df7-4d03-9439-60334f89e298", "d34d406d-6ef8-4297-9873-da34091b4471"],
    names: ["family & loved ones blessing", "family and loved ones blessing"],
  },
  {
    product: { kind: "upsell", key: "activation" },
    usd: 97,
    ids: ["36b240e7-10ed-4daa-bc7b-dc053f281ce2", checkoutCode(VENDEPAY_UPSELL_LINKS.activation)],
    names: [
      "90-day faith & abundance activation plan",
      "90-day faith and abundance activation plan",
    ],
  },
  {
    product: { kind: "upsell", key: "activationDiscount" },
    usd: 47,
    ids: [
      "49b1463e-8b6c-43c4-8206-189cdba68ac8",
      checkoutCode(VENDEPAY_UPSELL_LINKS.activationDiscount),
    ],
    names: [
      "90-day faith & abundance activation plan — special offer",
      "activation plan — special offer",
      "special offer",
    ],
  },
  {
    product: { kind: "upsell", key: "journey" },
    usd: 37,
    ids: ["619d4926-765e-4316-bb19-0ed6f379b3d8", checkoutCode(VENDEPAY_UPSELL_LINKS.journey)],
    names: ["sanctuary vip lifetime pass"],
  },
  {
    product: { kind: "upsell", key: "protection" },
    usd: 47,
    ids: ["9e94d2ad-803f-4d5d-96d7-d031384e56e5", checkoutCode(VENDEPAY_UPSELL_LINKS.protection)],
    names: ["the 7 holy seals", "7 holy seals"],
  },
  {
    product: { kind: "vip", key: "vip147" },
    usd: 147,
    ids: [checkoutCode(VENDEPAY_VIP_LINKS.vip147)],
    names: ["the 40-day breakthrough sanctuary", "40-day breakthrough sanctuary"],
  },
  {
    product: { kind: "vip", key: "vip197" },
    usd: 197,
    ids: [checkoutCode(VENDEPAY_VIP_LINKS.vip197)],
    names: ["365-day royal covenant & family vault", "365-day royal covenant"],
  },
  {
    product: { kind: "vip", key: "vip297" },
    usd: 297,
    ids: [checkoutCode(VENDEPAY_VIP_LINKS.vip297)],
    names: ["the inner circle", "1-year vip blessing"],
  },
];

const CATALOG_BY_ID = new Map<string, VendePayCatalogItem>();
for (const item of VENDEPAY_CATALOG) {
  for (const id of item.ids) CATALOG_BY_ID.set(id.toLowerCase(), item);
}

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i)! ^ b.charCodeAt(i)!;
  return diff === 0;
}

async function hmacHex(secret: string, content: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(content)));
}

async function tokensMatch(secret: string, supplied: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [expected, actual] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(secret)),
    crypto.subtle.digest("SHA-256", encoder.encode(supplied)),
  ]);
  const expectedBytes = new Uint8Array(expected);
  const actualBytes = new Uint8Array(actual);
  let difference = 0;
  for (let i = 0; i < expectedBytes.length; i += 1) {
    difference |= (expectedBytes[i] ?? 0) ^ (actualBytes[i] ?? 0);
  }
  return difference === 0;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function text(value: unknown, max: number): string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return String(value).slice(0, max);
  if (typeof value !== "string") return undefined;
  const clean = value.trim();
  return clean && clean.length <= max ? clean : undefined;
}

function pick(max: number, ...values: unknown[]): string | undefined {
  for (const value of values) {
    const found = text(value, max);
    if (found) return found;
  }
  return undefined;
}

const SIGNATURE_HEADERS = [
  "x-vendepay-signature",
  "x-webhook-signature",
  "x-hub-signature-256",
  "x-signature",
] as const;

const TIMESTAMP_TOLERANCE_SEC = 300;

function signatureHeader(headers: Headers): string | null {
  for (const name of SIGNATURE_HEADERS) {
    const value = headers.get(name);
    if (value?.trim()) return value.trim();
  }
  return null;
}

function parseTimestamped(header: string): { t: string; v1: string } | undefined {
  if (!header.includes("t=") || !header.includes("v1=")) return undefined;
  const parts: Record<string, string> = {};
  for (const piece of header.split(",")) {
    const eq = piece.indexOf("=");
    if (eq === -1) continue;
    parts[piece.slice(0, eq).trim()] = piece.slice(eq + 1).trim();
  }
  if (!parts["t"] || !parts["v1"]) return undefined;
  return { t: parts["t"], v1: parts["v1"] };
}

/** HMAC-SHA256 of the raw body, with or without a sha256= prefix, plus the timestamped form. */
export async function verifyVendePaySignature(
  body: string,
  signature: string | null,
  secret: string,
  nowMs = Date.now(),
): Promise<boolean> {
  if (!signature || !secret) return false;
  const provided = signature.trim();
  const timestamped = parseTimestamped(provided);
  if (timestamped) {
    const ts = Number(timestamped.t);
    if (!Number.isFinite(ts) || Math.abs(nowMs / 1000 - ts) > TIMESTAMP_TOLERANCE_SEC) return false;
    const expected = await hmacHex(secret, `${timestamped.t}.${body}`);
    return sameText(timestamped.v1.toLowerCase(), expected);
  }
  const hexPart = provided.toLowerCase().startsWith("sha256=")
    ? provided.slice("sha256=".length).trim().toLowerCase()
    : provided.toLowerCase();
  if (!/^[0-9a-f]+$/.test(hexPart)) return false;
  const expected = await hmacHex(secret, body);
  return sameText(hexPart, expected);
}

export async function signVendePayBody(body: string, secret: string): Promise<string> {
  return "sha256=" + (await hmacHex(secret, body));
}

export async function signVendePayTimestamped(
  body: string,
  secret: string,
  timestamp: number,
): Promise<string> {
  return `t=${timestamp},v1=${await hmacHex(secret, `${timestamp}.${body}`)}`;
}

/**
 * When the secret is unset, requests pass through (Mundpay bootstrap).
 * When it is set, a matching HMAC or shared token is required.
 */
export async function authorizeVendePayWebhook(
  request: Request,
  raw: string,
  secret: string | undefined,
): Promise<Response | null> {
  if (!secret) return null;
  const signature = signatureHeader(request.headers);
  if (signature && (await verifyVendePaySignature(raw, signature, secret))) return null;
  const token =
    new URL(request.url).searchParams.get("token") ?? request.headers.get("x-webhook-token");
  if (token && token.length <= 512 && (await tokensMatch(secret, token))) return null;
  return new Response("Unauthorized", { status: 401 });
}

function nestedSources(root: Record<string, unknown>): Record<string, unknown>[] {
  const keys = ["data", "sale", "order", "transaction", "payload"] as const;
  const out: Record<string, unknown>[] = [root];
  for (const key of keys) {
    const nested = asRecord(root[key]);
    if (nested) out.push(nested);
  }
  const data = asRecord(root["data"]);
  if (data) {
    for (const key of keys) {
      const nested = asRecord(data[key]);
      if (nested) out.push(nested);
    }
  }
  return out;
}

function firstRecord(
  sources: Record<string, unknown>[],
  ...keys: string[]
): Record<string, unknown> {
  for (const source of sources) {
    for (const key of keys) {
      const nested = asRecord(source[key]);
      if (nested) return nested;
    }
  }
  return {};
}

function firstText(
  sources: Record<string, unknown>[],
  max: number,
  ...keys: string[]
): string | undefined {
  for (const source of sources) {
    for (const key of keys) {
      const found = text(source[key], max);
      if (found) return found;
    }
  }
  return undefined;
}

function firstUnknown(sources: Record<string, unknown>[], ...keys: string[]): unknown {
  for (const source of sources) {
    for (const key of keys) {
      if (source[key] !== undefined && source[key] !== null && source[key] !== "")
        return source[key];
    }
  }
  return undefined;
}

/** Catalog cheapest offer is $12, so a value of 1000 or more is cents. */
export function vendepayAmountUnits(raw: unknown): number {
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n >= 1000 ? n / 100 : n;
}

function catalogUsd(products: readonly MundpayProduct[]): number {
  let total = 0;
  for (const product of products) {
    const item = VENDEPAY_CATALOG.find((row) => productKey(row.product) === productKey(product));
    if (item) total += item.usd;
  }
  return total;
}

function productKey(product: MundpayProduct): string {
  return product.kind === "tier" ? `tier-${product.count}` : `${product.kind}-${product.key}`;
}

/**
 * USD for Meta and UTMify. Prefer amountUsd, then a USD amount, then the catalog
 * price of the mapped products when the sale is in another currency.
 */
export function vendepayUsd(
  raw: unknown,
  currency: string,
  products: readonly MundpayProduct[],
  amountUsd?: unknown,
): number {
  const fromUsdField = vendepayAmountUnits(amountUsd);
  if (fromUsdField > 0) return fromUsdField;
  const converted = vendepayAmountUnits(raw);
  const code = currency.trim().toUpperCase();
  if (!code || code === "USD") {
    if (converted > 0) return converted;
    return catalogUsd(products);
  }
  const catalog = catalogUsd(products);
  return catalog > 0 ? catalog : converted;
}

function idsFrom(row: Record<string, unknown>): string[] {
  const nested = asRecord(row["product"]) ?? asRecord(row["offer"]) ?? asRecord(row["checkout"]);
  const values = [
    row["productId"],
    row["product_id"],
    row["offerId"],
    row["offer_id"],
    row["checkoutId"],
    row["checkout_id"],
    row["checkoutCode"],
    row["checkout_code"],
    row["sku"],
    row["id"],
    nested?.["id"],
    nested?.["productId"],
    nested?.["product_id"],
    nested?.["offerId"],
    nested?.["offer_id"],
  ];
  const ids: string[] = [];
  for (const value of values) {
    const found = text(value, 80);
    if (found) ids.push(found.toLowerCase());
  }
  const url = pick(300, row["checkoutUrl"], row["checkout_url"], row["url"], nested?.["url"]);
  if (url) {
    const match = /\/c\/([0-9a-f-]{36})/i.exec(url);
    if (match?.[1]) ids.push(match[1].toLowerCase());
  }
  return ids;
}

function offerName(row: Record<string, unknown>): string {
  const nested = asRecord(row["product"]) ?? asRecord(row["offer"]);
  return (
    pick(
      200,
      row["name"],
      row["productName"],
      row["product_name"],
      row["offerName"],
      row["offer_name"],
      row["title"],
      nested?.["name"],
      nested?.["title"],
      nested?.["productName"],
    ) ?? ""
  );
}

function catalogForIds(ids: readonly string[]): VendePayCatalogItem | undefined {
  for (const id of ids) {
    const found = CATALOG_BY_ID.get(id);
    if (found) return found;
  }
  return undefined;
}

function catalogForName(name: string): VendePayCatalogItem | undefined {
  const lower = name.toLowerCase();
  if (!lower) return undefined;
  const bump = bumpForName(lower);
  if (bump)
    return VENDEPAY_CATALOG.find(
      (item) => item.product.kind === "bump" && item.product.key === bump,
    );
  const vip = vipForOffer({ name: lower });
  if (vip)
    return VENDEPAY_CATALOG.find((item) => item.product.kind === "vip" && item.product.key === vip);
  if (
    lower.includes("special offer") ||
    (lower.includes("activation") && (lower.includes("discount") || lower.includes("50%")))
  ) {
    return VENDEPAY_CATALOG.find(
      (item) => item.product.kind === "upsell" && item.product.key === "activationDiscount",
    );
  }
  for (const item of VENDEPAY_CATALOG) {
    if (item.names.some((hint) => lower.includes(hint))) return item;
  }
  if (lower.includes("sanctuary") || lower.includes("lifetime pass")) {
    return VENDEPAY_CATALOG.find(
      (item) => item.product.kind === "upsell" && item.product.key === "journey",
    );
  }
  if (lower.includes("activation") || lower.includes("90-day") || lower.includes("90 day")) {
    return VENDEPAY_CATALOG.find(
      (item) => item.product.kind === "upsell" && item.product.key === "activation",
    );
  }
  if (lower.includes("holy seals") || lower.includes("7 seals")) {
    return VENDEPAY_CATALOG.find(
      (item) => item.product.kind === "upsell" && item.product.key === "protection",
    );
  }
  return undefined;
}

const UNIQUE_PRICE: Record<number, MundpayProduct> = {
  12: { kind: "bump", key: "familyBlessing" },
  17: { kind: "bump", key: "psalm91" },
  27: { kind: "tier", count: 60 },
  37: { kind: "upsell", key: "journey" },
  77: { kind: "tier", count: 180 },
  97: { kind: "upsell", key: "activation" },
  100: { kind: "tier", count: 240 },
  147: { kind: "vip", key: "vip147" },
  197: { kind: "vip", key: "vip197" },
  297: { kind: "vip", key: "vip297" },
};

/**
 * Product UUID or checkout code wins, then the normalised name. $47 is never
 * resolved by price alone, because Roots, the activation downsell and Holy Seals share it.
 */
export function productForVendePayOffer(input: {
  ids?: readonly string[];
  name?: string;
  usd?: number;
}): MundpayProduct | null {
  const byId = catalogForIds(input.ids ?? []);
  if (byId) return byId.product;
  const name = input.name ?? "";
  const byName = catalogForName(name);
  if (byName) {
    if (
      byName.product.kind === "upsell" &&
      byName.product.key === "activation" &&
      (input.usd === 47 || name.toLowerCase().includes("special"))
    ) {
      return { kind: "upsell", key: "activationDiscount" };
    }
    return byName.product;
  }
  const usd = Math.round(input.usd ?? 0);
  if (!name && usd) {
    const bump = bumpForPrice(usd);
    if (bump) return { kind: "bump", key: bump };
    return UNIQUE_PRICE[usd] ?? null;
  }
  return null;
}

const LINE_ITEM_KEYS = [
  "items",
  "offers",
  "products",
  "order_bumps",
  "orderBumps",
  "bumps",
] as const;

function productsFromSources(sources: Record<string, unknown>[]): MundpayProduct[] {
  const products: MundpayProduct[] = [];
  const seen = new Set<string>();
  const push = (mapped: MundpayProduct | null) => {
    if (!mapped) return;
    const id = productKey(mapped);
    if (seen.has(id)) return;
    seen.add(id);
    products.push(mapped);
  };
  for (const source of sources) {
    for (const key of LINE_ITEM_KEYS) {
      const rows = source[key];
      if (!Array.isArray(rows)) continue;
      for (const offer of rows) {
        const row = asRecord(offer);
        if (!row) continue;
        push(
          productForVendePayOffer({
            ids: idsFrom(row),
            name: offerName(row),
            usd: Math.round(
              vendepayAmountUnits(
                row["amount"] ?? row["price"] ?? row["unitAmount"] ?? row["total"],
              ),
            ),
          }),
        );
      }
    }
  }
  if (products.length === 0) {
    for (const source of sources) {
      push(
        productForVendePayOffer({
          ids: idsFrom(source),
          name:
            offerName(source) ||
            pick(
              200,
              source["productName"],
              source["product_name"],
              source["offerName"],
              source["offer_name"],
            ) ||
            "",
          usd: Math.round(vendepayAmountUnits(source["amount"] ?? source["price"])),
        }),
      );
    }
  }
  return products;
}

const TIER_BY_PRICE: Record<number, PrayerCount> = { 27: 60, 47: 120, 77: 180, 100: 240 };
const COMBO_BUMP_SETS: readonly (readonly BumpKey[])[] = [
  ["psalm91", "familyBlessing"],
  ["psalm91"],
  ["familyBlessing"],
];

function comboForAmount(
  amount: number,
): { count: PrayerCount; bumps: readonly BumpKey[] } | undefined {
  const usd = Math.round(amount);
  for (const bumps of COMBO_BUMP_SETS) {
    const extra = bumps.reduce((sum, key) => sum + ORDER_BUMPS[key].usd, 0);
    const count = TIER_BY_PRICE[usd - extra];
    if (count) return { count, bumps };
  }
  return undefined;
}

function withComboProducts(found: MundpayProduct[], amount: number): MundpayProduct[] {
  const combo = comboForAmount(amount);
  if (!combo) {
    if (found.length === 0 && amount) {
      const fallback = productForVendePayOffer({ usd: Math.round(amount) });
      return fallback ? [fallback] : [];
    }
    return found;
  }
  const bumpProduct = (key: BumpKey): MundpayProduct => ({ kind: "bump", key });
  const onlyComboBumps =
    found.length > 0 &&
    found.every((product) => product.kind === "bump" && combo.bumps.includes(product.key));
  if (found.length === 0 || onlyComboBumps) {
    return [{ kind: "tier", count: combo.count }, ...combo.bumps.map(bumpProduct)];
  }
  const hasKit = found.some((product) => product.kind === "tier" && product.count === combo.count);
  if (!hasKit) return found;
  const missing = combo.bumps.filter(
    (key) => !found.some((product) => product.kind === "bump" && product.key === key),
  );
  return missing.length ? [...found, ...missing.map(bumpProduct)] : found;
}

const TRACKING_ALIASES: Record<string, string> = {
  utm_source: "utm_source",
  utmsource: "utm_source",
  utm_medium: "utm_medium",
  utmmedium: "utm_medium",
  utm_campaign: "utm_campaign",
  utmcampaign: "utm_campaign",
  utm_content: "utm_content",
  utmcontent: "utm_content",
  utm_term: "utm_term",
  utmterm: "utm_term",
  src: "src",
  sck: "sck",
  fbclid: "fbclid",
  fbc: "fbc",
  fbp: "fbp",
  clickid: "clickid",
  click_id: "clickid",
  xcod: "xcod",
  client_reference_id: "client_reference_id",
};

function putTracking(out: Record<string, string>, key: string, value: unknown): void {
  const mapped = TRACKING_ALIASES[key.replace(/-/g, "_").toLowerCase()];
  if (!mapped) return;
  const found = text(value, 500);
  if (found && !out[mapped]) out[mapped] = found;
}

function trackingFromUrl(url: string, out: Record<string, string>): void {
  try {
    const parsed = new URL(url);
    for (const [key, value] of parsed.searchParams.entries()) putTracking(out, key, value);
  } catch {
    /* A landing URL that is not absolute still leaves the rest of the payload intact. */
  }
}

function collectTracking(sources: Record<string, unknown>[]): Record<string, string> {
  const tracking: Record<string, string> = {};
  for (const source of sources) {
    const nested =
      asRecord(source["tracking"]) ?? asRecord(source["utm"]) ?? asRecord(source["metadata"]);
    if (nested) {
      for (const [key, value] of Object.entries(nested)) putTracking(tracking, key, value);
    }
    for (const [key, value] of Object.entries(source)) putTracking(tracking, key, value);
    const landing = pick(
      800,
      source["landingUrl"],
      source["landing_url"],
      source["checkoutUrl"],
      source["checkout_url"],
    );
    if (landing) trackingFromUrl(landing, tracking);
  }
  if (tracking["fbclid"] && !tracking["fbc"])
    tracking["fbc"] = `fb.1.${Date.now()}.${tracking["fbclid"]}`;
  return tracking;
}

function normaliseToken(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

const PAID = new Set([
  "paid",
  "approved",
  "completed",
  "complete",
  "authorized",
  "succeeded",
  "success",
  "confirmed",
  "venda_aprovada",
  "sale.approved",
  "order.paid",
  "payment.succeeded",
  "aprovada",
  "aprovado",
]);
const REFUSED = new Set([
  "refused",
  "declined",
  "failed",
  "venda_recusada",
  "sale.refused",
  "sale.declined",
  "order.refused",
  "recusada",
  "recusado",
]);
const REFUNDED = new Set([
  "refunded",
  "refund",
  "venda_reembolsada",
  "sale.refunded",
  "order.refunded",
  "reembolsada",
  "reembolsado",
  "partial_refund",
  "sale.partial_refund",
]);
const CHARGEBACK = new Set([
  "chargeback",
  "chargedback",
  "sale.chargeback",
  "order.chargeback",
  "sale.chargeback_lost",
]);
const PENDING = new Set([
  "pending",
  "waiting_payment",
  "waiting",
  "pix_gerado",
  "boleto_gerado",
  "sale.created",
  "order.pending",
  "aguardando",
  "aguardando_pagamento",
]);
const ABANDONED = new Set([
  "abandoned",
  "checkout_abandonado",
  "checkout.abandoned",
  "abandoned_cart",
  "carrinho_abandonado",
]);
const TEST = new Set(["test", "ping", "webhook.test", "webhook_test"]);

export function classifyVendePayEvent(event: string, status: string | undefined): VendePayKind {
  const tokens = [event, status ?? ""].map(normaliseToken).filter(Boolean);
  for (const token of tokens) {
    if (TEST.has(token) || token.endsWith(".test")) return "test";
  }
  for (const token of tokens) {
    if (CHARGEBACK.has(token) || token.includes("chargeback")) return "chargedback";
  }
  for (const token of tokens) {
    if (REFUNDED.has(token) || token.includes("refund")) return "refunded";
  }
  for (const token of tokens) {
    if (PAID.has(token) || token.endsWith(".approved") || token.endsWith(".paid")) return "paid";
  }
  for (const token of tokens) {
    if (
      REFUSED.has(token) ||
      token.includes("refus") ||
      token.includes("declin") ||
      token.includes("recus")
    ) {
      return "refused";
    }
  }
  for (const token of tokens) {
    if (ABANDONED.has(token) || token.includes("abandon")) return "abandoned";
  }
  for (const token of tokens) {
    if (
      PENDING.has(token) ||
      token.includes("pending") ||
      token.includes("waiting") ||
      token.includes("pix") ||
      token.includes("boleto")
    ) {
      return "waiting_payment";
    }
  }
  return "other";
}

function hasCustomerOrOrder(order: Pick<VendePayOrder, "id" | "email" | "products">): boolean {
  return Boolean(order.id || order.email || order.products.length);
}

export function isVendePayTestPayload(body: unknown, order: VendePayOrder): boolean {
  if (order.kind === "test") return true;
  const root = asRecord(body) ?? {};
  if (Object.keys(root).length === 0) return true;
  if (order.livemode === false && !hasCustomerOrOrder(order)) return true;
  const event = normaliseToken(order.event);
  if (!event && !order.status && !hasCustomerOrOrder(order)) return true;
  return false;
}

export function parseVendePayOrder(body: unknown): VendePayOrder {
  const root = asRecord(body) ?? {};
  const sources = nestedSources(root);
  const customer = firstRecord(sources, "customer", "buyer", "client", "comprador");
  const event =
    firstText([root, ...sources], 80, "event", "event_type", "eventType", "type", "evento") ?? "";
  const status = firstText(
    sources,
    60,
    "status",
    "sale_status",
    "saleStatus",
    "payment_status",
    "paymentStatus",
  );
  const nestedOnly = sources.filter((source) => source !== root);
  const id =
    firstText(
      sources,
      100,
      "transactionId",
      "transaction_id",
      "orderId",
      "order_id",
      "saleId",
      "sale_id",
    ) ??
    firstText(nestedOnly.length ? nestedOnly : sources, 100, "id") ??
    firstText([root], 100, "id");
  const email = pick(
    254,
    customer["email"],
    customer["mail"],
    firstUnknown(sources, "email", "customerEmail", "customer_email"),
  );
  const name = pick(
    120,
    customer["name"],
    customer["fullName"],
    customer["full_name"],
    firstUnknown(sources, "name", "customerName"),
  );
  const phone = pick(40, customer["phone"], customer["telefone"], firstUnknown(sources, "phone"));
  const currency = (
    firstText(sources, 8, "currency", "currencyCode", "currency_code", "moeda") ?? "USD"
  ).toUpperCase();
  const productsFound = productsFromSources(sources);
  const rawAmount = firstUnknown(sources, "amount", "total", "value", "price", "valor");
  const amountUsd = firstUnknown(sources, "amountUsd", "amount_usd", "usdAmount", "usd_amount");
  const provisional = vendepayUsd(rawAmount, currency, productsFound, amountUsd);
  const products = withComboProducts(productsFound, provisional);
  const amount = vendepayUsd(rawAmount, currency, products, amountUsd);
  const livemodeRaw = firstUnknown([root, ...sources], "livemode", "liveMode", "live_mode");
  const livemode = typeof livemodeRaw === "boolean" ? livemodeRaw : undefined;
  const kind = classifyVendePayEvent(event, status);
  return {
    event,
    kind,
    ...(id ? { id } : {}),
    ...(status ? { status } : {}),
    ...(email ? { email: email.toLowerCase() } : {}),
    ...(name ? { name } : {}),
    ...(phone ? { phone } : {}),
    amount,
    currency:
      currency === "BRL" && amount !== vendepayAmountUnits(rawAmount) ? "USD" : currency || "USD",
    products,
    tracking: collectTracking(sources),
    ...(livemode !== undefined ? { livemode } : {}),
  };
}

export function utmifyStatusFor(
  kind: VendePayKind,
): "waiting_payment" | "paid" | "refused" | "refunded" | "chargedback" | null {
  if (
    kind === "paid" ||
    kind === "waiting_payment" ||
    kind === "refused" ||
    kind === "refunded" ||
    kind === "chargedback"
  ) {
    return kind;
  }
  return null;
}
