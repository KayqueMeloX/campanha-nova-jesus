import { z } from "zod";

/**
 * Shared rules for the browser signals Meta uses to match an event to a person.
 * Client-safe: the checkout page, the public event route and the payment webhook all use it,
 * so the keys the browser saves are exactly the keys the webhook looks up.
 */

export const META_EVENT_MAX_BYTES = 4096;
export const MAX_LOOKUP_KEYS = 6;
const KEY_MAX = 120;
const KEY_PATTERN = /^[A-Za-z0-9_.:-]+$/;
const SITE_HOSTS = new Set([
  "jesuscristoapp.com",
  "www.jesuscristoapp.com",
  "godjesus.lovable.app",
  "jesuscristoapp2.lovable.app",
  "id-preview--55115ad6-c287-4469-9b61-a05dd6ff3ac2.lovable.app",
]);
const PROJECT_ID = "2bad1215-3252-4cdb-a8e1-36d7683abee7";

/** True for the live domain and this project's own Lovable preview hosts. */
export function isSiteHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return SITE_HOSTS.has(host) || (host.endsWith(".lovable.app") && host.includes(PROJECT_ID));
}
function isSiteUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && isSiteHost(url.hostname);
  } catch { return false; }
}

const cookieValue = z.string().min(1).regex(/^[A-Za-z0-9._-]+$/);
export const metaEventSchema = z.object({
  event_name: z.enum(["Lead", "InitiateCheckout"]),
  event_id: z.string().min(1).max(100).regex(/^[A-Za-z0-9_.:-]+$/),
  value: z.number().min(0).max(500).optional(),
  currency: z.literal("USD").optional(),
  content_name: z.string().max(100).regex(/^[A-Za-z0-9 _.-]+$/).optional(),
  event_source_url: z.string().max(2000).refine(isSiteUrl).optional(),
  fbp: cookieValue.max(200).optional(),
  fbc: cookieValue.max(600).optional(),
  keys: z.array(z.string().min(1).max(KEY_MAX).regex(KEY_PATTERN)).max(MAX_LOOKUP_KEYS).optional(),
}).strict();
export type MetaEventInput = z.infer<typeof metaEventSchema>;

/**
 * Every 24-character lowercase hex id inside a value. UTMify glues its lead id to other
 * characters (utm_source=FBjLj6<id>), so each window of a longer hex run is a candidate.
 */
export function hexIdCandidates(value: string | null | undefined): string[] {
  const out: string[] = [];
  for (const run of (value ?? "").match(/[0-9a-f]{24,}/g) ?? []) {
    for (let i = 0; i + 24 <= run.length && i < 8; i += 1) out.push(run.slice(i, i + 24));
  }
  return out;
}

/** Lookup key for an ad click id; cut to the key limit the same way on both sides. */
export function fbclidKey(fbclid: string | null | undefined): string | null {
  const clean = (fbclid ?? "").trim();
  if (!clean || !/^[A-Za-z0-9_-]+$/.test(clean)) return null;
  return `fbclid:${clean}`.slice(0, KEY_MAX);
}

/** The click id inside Meta's `_fbc` cookie (fb.1.<time>.<fbclid>). */
export function fbclidFromFbc(fbc: string | null | undefined): string | null {
  const match = /^fb\.\d+\.\d+\.(.+)$/.exec((fbc ?? "").trim());
  return match?.[1] ?? null;
}

function unique(keys: readonly (string | null | undefined)[], max: number): string[] {
  const out: string[] = [];
  for (const key of keys) {
    if (key && KEY_PATTERN.test(key) && key.length <= KEY_MAX && !out.includes(key)) out.push(key);
    if (out.length >= max) break;
  }
  return out;
}

const HEX_PARAMS = ["sck", "xcod", "src", "utm_source"] as const;
export interface BrowserKeySources { search: string; leadJson?: string | null; fbc?: string | null }

/** Keys the browser saves at checkout: the UTMify lead id first, then the ad click id. */
export function browserLookupKeys({ search, leadJson, fbc }: BrowserKeySources): string[] {
  const params = new URLSearchParams(search);
  let leadId: string | null = null;
  try {
    const lead = JSON.parse(leadJson || "null") as { _id?: unknown } | null;
    if (lead && typeof lead._id === "string" && /^[0-9a-f]{24}$/.test(lead._id)) leadId = lead._id;
  } catch { leadId = null; }
  const click = fbclidKey(params.get("fbclid")) ?? fbclidKey(fbclidFromFbc(fbc));
  // The click id keeps a reserved place: a long hex run in the URL must not crowd it out.
  const ids = unique([leadId, ...HEX_PARAMS.flatMap((k) => hexIdCandidates(params.get(k)))], click ? MAX_LOOKUP_KEYS - 1 : MAX_LOOKUP_KEYS);
  return unique([...ids, click], MAX_LOOKUP_KEYS);
}

/** Keys the webhook can rebuild from what Mundpay returns for the order. */
export function trackingLookupKeys(tracking: Readonly<Record<string, string>>): string[] {
  const ids: string[] = [];
  for (const [name, value] of Object.entries(tracking)) {
    if (name !== "fbclid") ids.push(...hexIdCandidates(value));
  }
  const embedded = /::([A-Za-z0-9_-]{16,})::/.exec(tracking["utm_content"] ?? "");
  const clicks = [fbclidKey(tracking["fbclid"]), fbclidKey(embedded?.[1]), fbclidKey(fbclidFromFbc(tracking["fbc"] ?? tracking["_fbc"]))];
  return unique([...clicks, ...ids], 24);
}

/** Visitor IP from the proxy headers, or undefined when none looks like an address. */
export function clientIpFromHeaders(headers: Headers): string | undefined {
  const candidates = [headers.get("cf-connecting-ip"), headers.get("x-forwarded-for")?.split(",")[0], headers.get("x-real-ip")];
  for (const raw of candidates) {
    const ip = (raw ?? "").trim();
    if (ip && ip.length <= 64 && /^[0-9A-Fa-f:.]+$/.test(ip)) return ip;
  }
  return undefined;
}

export interface CheckoutSignals { fbp?: string; fbc?: string; clientIpAddress?: string; clientUserAgent?: string }
