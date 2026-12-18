/**
 * Whop webhook helpers (Standard Webhooks).
 * Signed content = `${webhook-id}.${webhook-timestamp}.${rawBody}`, HMAC-SHA256.
 * `webhook-signature` is one or more space-separated `v1,<base64>` values.
 * A `ws_` secret is used as raw UTF-8. A `whsec_` secret is also tried as base64.
 */
import type { MundpayProduct } from "@/lib/mundpay";
import type { PrayerCount } from "@/lib/prayer-tiers";
import { WHOP_COMPANY_ID, WHOP_PRODUCT_BY_ID, type WhopProduct } from "@/lib/whop-links";
import type { UpsellKey } from "@/lib/upsell-flow";

export type { UpsellKey };

function b64(bytes: ArrayBuffer): string {
  let s = "";
  const u = new Uint8Array(bytes);
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]!);
  return btoa(s);
}

function candidateKeys(secret: string): Uint8Array<ArrayBuffer>[] {
  const enc = new TextEncoder();
  const keys: Uint8Array<ArrayBuffer>[] = [enc.encode(secret) as Uint8Array<ArrayBuffer>];
  const raw = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  try {
    const bin = atob(raw);
    keys.push(Uint8Array.from(bin, (c) => c.charCodeAt(0)) as Uint8Array<ArrayBuffer>);
  } catch {
    /* A ws_ secret is not base64, and the raw key above is the one Whop uses. */
  }
  return keys;
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i)! ^ b.charCodeAt(i)!;
  return diff === 0;
}

export async function verifyWhopSignature(
  body: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string,
  nowMs = Date.now(),
): Promise<boolean> {
  const { id, timestamp, signature } = headers;
  if (!id || !timestamp || !signature || !secret) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowMs / 1000 - ts) > 300) return false;
  const provided = signature
    .split(" ")
    .map((part) => {
      const comma = part.indexOf(",");
      return comma === -1 ? "" : part.slice(comma + 1);
    })
    .filter(Boolean);
  if (provided.length === 0) return false;
  const content = new TextEncoder().encode(`${id}.${timestamp}.${body}`);
  for (const key of candidateKeys(secret)) {
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      key,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const expected = b64(await crypto.subtle.sign("HMAC", cryptoKey, content));
    if (provided.some((part) => sameText(part, expected))) return true;
  }
  return false;
}

export const UPSELL_NAMES: Record<UpsellKey, string> = {
  activation: "90-Day Faith Activation Plan",
  activationDiscount: "90-Day Faith Activation Plan",
  journey: "Sanctuary VIP Lifetime Pass",
  protection: "The 7 Holy Seals — Family Prayer Study",
};

/** PDF deliverable (in /media/ebooks) emailed for each upsell. */
export const UPSELL_PDFS: Record<UpsellKey, string> = {
  activation: "90-Day-Faith-Activation-Plan.pdf",
  activationDiscount: "90-Day-Faith-Activation-Plan.pdf",
  journey: "Faith-Daily-Sanctuary-Devotional.pdf",
  protection: "The-7-Holy-Seals-Family-Prayer-Study.pdf",
};

export interface WhopPayment {
  id: string | undefined;
  email: string | undefined;
  name: string | undefined;
  amount: number;
  currency: string;
  /** Prayer count of a recognised front kit in this payment. */
  tier: PrayerCount | undefined;
  /** First recognised upsell in this payment, when it is not only a front kit. */
  upsell: UpsellKey | undefined;
  products: MundpayProduct[];
  memberId: string | undefined;
  paymentMethodId: string | undefined;
  membershipId: string | undefined;
  companyIds: string[];
  status: string | undefined;
}

const STOP_STATUSES = new Set([
  "failed",
  "declined",
  "refunded",
  "canceled",
  "cancelled",
  "void",
  "uncollectible",
  "past_due",
]);

/** payment.succeeded is the fulfillment event. A failed status on that event is not delivered. */
export function isFulfillableWhopEvent(event: string, status: string | undefined): boolean {
  if (event !== "payment.succeeded") return false;
  if (!status) return true;
  return !STOP_STATUSES.has(status.toLowerCase());
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function num(value: unknown): number | undefined {
  const record = asRecord(value);
  if (record && "amount" in record) return num(record["amount"]);
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return undefined;
}

/** Major units. An integer of 1000 or more is cents (no catalog price is that large in dollars). */
function dollars(value: unknown): number | undefined {
  const amount = num(value);
  if (amount === undefined) return undefined;
  if (Number.isInteger(amount) && Math.abs(amount) >= 1000) return amount / 100;
  return amount;
}

function collect(value: unknown, visit: (text: string) => void, depth = 0): void {
  if (depth > 8 || value == null) return;
  if (typeof value === "string") {
    visit(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collect(item, visit, depth + 1);
    return;
  }
  const record = asRecord(value);
  if (!record) return;
  for (const nested of Object.values(record)) collect(nested, visit, depth + 1);
}

function matchingIds(payload: unknown, pattern: RegExp): string[] {
  const found: string[] = [];
  collect(payload, (text) => {
    if (text.length <= 80 && pattern.test(text) && !found.includes(text)) found.push(text);
  });
  return found;
}

const PROD_ID = /^prod_[A-Za-z0-9]+$/;
const PAY_ID = /^pay_(?!t_)[A-Za-z0-9]+$/;
const MEMBER_ID = /^mber_[A-Za-z0-9]+$/;
const METHOD_ID = /^payt_[A-Za-z0-9]+$/;
const MEMBERSHIP_ID = /^mem_[A-Za-z0-9]+$/;
const COMPANY_ID = /^biz_[A-Za-z0-9]+$/;

/** Recognised Growth Compass products in payload order. Price is never used, because several offers cost $47. */
export function productsForWhopPayload(payload: unknown): MundpayProduct[] {
  const seen = new Set<string>();
  const products: MundpayProduct[] = [];
  for (const id of matchingIds(payload, PROD_ID)) {
    const product = WHOP_PRODUCT_BY_ID[id];
    if (!product) continue;
    const key =
      product.role === "tier" ? `tier-${product.prayers}` : `${product.role}-${product.key}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const mapped = toMundpayProduct(product);
    if (mapped) products.push(mapped);
  }
  return products;
}

function toMundpayProduct(product: WhopProduct): MundpayProduct | undefined {
  if (product.role === "tier" && product.prayers) return { kind: "tier", count: product.prayers };
  if (product.role === "upsell" && product.upsell) return { kind: "upsell", key: product.upsell };
  if (product.role === "bump") return { kind: "bump", key: "psalm91" };
  return undefined;
}

export function upsellForWhopPayment(data: unknown): UpsellKey | undefined {
  const upsell = productsForWhopPayload(data).find((product) => product.kind === "upsell");
  return upsell?.kind === "upsell" ? upsell.key : undefined;
}

export function tierForWhopPayment(data: unknown): PrayerCount | undefined {
  const tier = productsForWhopPayload(data).find((product) => product.kind === "tier");
  return tier?.kind === "tier" ? tier.count : undefined;
}

/** True when the payload names our company, or names no company at all. */
export function isGrowthCompassPayment(companyIds: readonly string[]): boolean {
  return companyIds.length === 0 || companyIds.includes(WHOP_COMPANY_ID);
}

function firstEmail(payload: unknown): string | undefined {
  const data = asRecord(asRecord(payload)?.["data"]) ?? asRecord(payload) ?? {};
  const user = asRecord(data["user"]);
  const member = asRecord(data["member"]);
  const billing = asRecord(data["billing_address"]);
  const candidates = [
    data["customer_email"],
    data["user_email"],
    data["email"],
    user?.["email"],
    member?.["email"],
    billing?.["email"],
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.includes("@"))
      return candidate.trim().toLowerCase().slice(0, 254);
  }
  return undefined;
}

function firstName(payload: unknown): string | undefined {
  const data = asRecord(asRecord(payload)?.["data"]) ?? {};
  const user = asRecord(data["user"]);
  const member = asRecord(data["member"]);
  const billing = asRecord(data["billing_address"]);
  const candidates = [
    user?.["name"],
    member?.["name"],
    billing?.["name"],
    data["customer_name"],
    user?.["username"],
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim().slice(0, 200);
  }
  return undefined;
}

function firstStatus(payload: unknown): string | undefined {
  const root = asRecord(payload) ?? {};
  const data = asRecord(root["data"]) ?? {};
  const status = data["status"] ?? data["substatus"] ?? root["status"];
  return typeof status === "string" && status.trim() ? status.trim().toLowerCase() : undefined;
}

function paymentAmount(data: Record<string, unknown>): number {
  const raw =
    data["usd_total"] ??
    data["total"] ??
    data["amount_charged"] ??
    data["subtotal"] ??
    data["final_amount"] ??
    data["amount"] ??
    0;
  return dollars(raw) ?? 0;
}

/** Reads the current payment.succeeded shape and the older amount fields. */
export function parseWhopPayment(payload: unknown): { event: string; payment: WhopPayment } {
  const root = asRecord(payload) ?? {};
  const data = asRecord(root["data"]) ?? root;
  const event = String(root["type"] ?? root["action"] ?? "");
  const products = productsForWhopPayload(payload);
  const tier = products.find((product) => product.kind === "tier");
  const upsell = products.find((product) => product.kind === "upsell");
  const paymentIds = matchingIds(data, PAY_ID);
  const memberIds = matchingIds(payload, MEMBER_ID);
  const methodIds = matchingIds(payload, METHOD_ID);
  const membershipIds = matchingIds(payload, MEMBERSHIP_ID);
  const explicitPayment =
    typeof data["id"] === "string" && data["id"].startsWith("pay_") ? data["id"] : paymentIds[0];
  return {
    event,
    payment: {
      id: explicitPayment,
      email: firstEmail(payload),
      name: firstName(payload),
      amount: paymentAmount(data),
      currency: String(data["currency"] ?? "usd").toUpperCase(),
      tier: tier?.kind === "tier" ? tier.count : undefined,
      upsell: upsell?.kind === "upsell" ? upsell.key : undefined,
      products,
      memberId: memberIds[0],
      paymentMethodId: methodIds[0],
      membershipId: membershipIds[0],
      companyIds: matchingIds(payload, COMPANY_ID),
      status: firstStatus(payload),
    },
  };
}
