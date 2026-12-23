import type { MundpayProduct } from "@/lib/mundpay";
import type { PrayerCount } from "@/lib/prayer-tiers";

/**
 * KashPay webhook helpers.
 * `X-KashPay-Signature` is `sha256=` plus HMAC-SHA256 hex of the raw body.
 */

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i)! ^ b.charCodeAt(i)!;
  return diff === 0;
}

export async function verifyKashPaySignature(
  body: string,
  signature: string | null,
  secret: string,
): Promise<boolean> {
  if (!signature || !secret) return false;
  const provided = signature.trim().toLowerCase();
  if (!provided.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expected =
    "sha256=" + hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  return sameText(provided, expected);
}

export async function signKashPayBody(body: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return "sha256=" + hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function text(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value.trim();
  return clean && clean.length <= max ? clean : undefined;
}

/** KashPay amounts are cents. A value under 1000 cannot be cents for this catalog. */
export function kashpayUsd(raw: unknown): number {
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n >= 1000 ? n / 100 : n;
}

const TIER_BY_PRICE: Record<number, PrayerCount> = { 27: 60, 47: 120, 77: 180, 100: 240 };

/** Name wins, then the matching amount, so the three $47 offers stay distinct. */
export function productForKashPayOffer(name: string, usd: number): MundpayProduct | null {
  const lower = name.toLowerCase();
  if (lower.includes("sanctuary") || lower.includes("lifetime pass")) {
    return usd === 0 || usd === 37 ? { kind: "upsell", key: "journey" } : null;
  }
  if (lower.includes("seal") || lower.includes("holy seals")) {
    return usd === 0 || usd === 47 ? { kind: "upsell", key: "protection" } : null;
  }
  if (lower.includes("activation") || lower.includes("90-day") || lower.includes("90 day")) {
    if (lower.includes("50%") || lower.includes("discount") || usd === 47) {
      return usd === 0 || usd === 47 ? { kind: "upsell", key: "activationDiscount" } : null;
    }
    return usd === 0 || usd === 97 ? { kind: "upsell", key: "activation" } : null;
  }
  const named = lower.match(/(\d{2,3})\s+sacred\s+prayers/);
  if (named) {
    const count = Number(named[1]);
    if (count === 60 && (usd === 0 || usd === 27)) return { kind: "tier", count: 60 };
    if (count === 120 && (usd === 0 || usd === 47)) return { kind: "tier", count: 120 };
    if (count === 180 && (usd === 0 || usd === 77)) return { kind: "tier", count: 180 };
    if (count === 240 && (usd === 0 || usd === 100)) return { kind: "tier", count: 240 };
  }
  if (lower.includes("seed of faith") && (usd === 0 || usd === 27)) return { kind: "tier", count: 60 };
  if (lower.includes("roots of faith") && (usd === 0 || usd === 47)) return { kind: "tier", count: 120 };
  if (lower.includes("harvest of faith") && (usd === 0 || usd === 77)) {
    return { kind: "tier", count: 180 };
  }
  if (lower.includes("legacy of faith") && (usd === 0 || usd === 100)) {
    return { kind: "tier", count: 240 };
  }
  if (!lower && TIER_BY_PRICE[usd]) return { kind: "tier", count: TIER_BY_PRICE[usd]! };
  return null;
}

export interface KashPayOrder {
  event: string;
  id?: string | undefined;
  status?: string | undefined;
  email?: string | undefined;
  name?: string | undefined;
  amount: number;
  currency: string;
  products: MundpayProduct[];
  tracking: Record<string, string>;
}

export function parseKashPayOrder(body: unknown): KashPayOrder {
  const root = asRecord(body) ?? {};
  const data = asRecord(root["data"]) ?? root;
  const customer = asRecord(data["customer"]) ?? {};
  const trackingRaw = asRecord(data["tracking"]) ?? {};
  const tracking: Record<string, string> = {};
  for (const [key, value] of Object.entries(trackingRaw)) {
    if (typeof value === "string" && value.trim() && value.length <= 500) tracking[key] = value.trim();
  }
  const offers = Array.isArray(data["offers"]) ? data["offers"] : [];
  const products: MundpayProduct[] = [];
  const seen = new Set<string>();
  for (const offer of offers) {
    const row = asRecord(offer);
    if (!row) continue;
    const mapped = productForKashPayOffer(
      text(row["name"], 200) ?? "",
      Math.round(kashpayUsd(row["price"] ?? row["total"])),
    );
    if (!mapped) continue;
    const key = mapped.kind === "tier" ? `tier-${mapped.count}` : `${mapped.kind}-${mapped.key}`;
    if (seen.has(key)) continue;
    seen.add(key);
    products.push(mapped);
  }
  const amount = kashpayUsd(data["amount"]);
  if (products.length === 0 && amount) {
    const fallback = productForKashPayOffer("", Math.round(amount));
    if (fallback) products.push(fallback);
  }
  return {
    event: text(root["event"], 80) ?? "",
    ...(text(data["id"], 80) ? { id: text(data["id"], 80) } : {}),
    ...(text(data["status"], 40) ? { status: text(data["status"], 40) } : {}),
    ...(text(customer["email"], 254) ? { email: text(customer["email"], 254) } : {}),
    ...(text(customer["name"], 120) ? { name: text(customer["name"], 120) } : {}),
    amount,
    currency: (text(data["currency"], 8) ?? "USD").toUpperCase(),
    products,
    tracking,
  };
}

export function isKashPayPaidEvent(event: string, status: string | undefined): boolean {
  if (event !== "order.paid") return false;
  if (!status) return true;
  return status.toLowerCase() === "paid";
}

export function isKashPayRefundEvent(event: string): boolean {
  return event === "order.refunded" || event === "order.chargeback";
}
