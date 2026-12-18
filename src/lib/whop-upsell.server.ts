import { z } from "zod";
import { clientIpFromHeaders, isSiteHost } from "@/lib/meta-signals";
import { SITE_URL } from "@/lib/site";
import { FALLBACK_CHECKOUT } from "@/lib/checkout-links";
import {
  WHOP_COMPANY_ID,
  isWhopUpsellStep,
  whopCheckoutUrl,
  whopProduct,
  whopUpsellNextUrl,
  type WhopUpsellStep,
} from "@/lib/whop-links";
import {
  findWhopPayment,
  saveWhopPayment,
  type SavedWhopPayment,
} from "@/lib/whop-payment-store.server";

const requestSchema = z.object({
  step: z.string().max(40),
  paymentId: z.string().max(80).optional(),
  memberId: z.string().max(80).optional(),
  email: z.string().max(254).optional(),
  membershipId: z.string().max(80).optional(),
  search: z.string().max(2000).optional(),
});

const MEMBER = /^mber_[A-Za-z0-9]+$/;
const METHOD = /^payt_[A-Za-z0-9]+$/;
const MEMBERSHIP = /^mem_[A-Za-z0-9]+$/;
const LOOKUP_ID = /^[A-Za-z0-9_-]{6,80}$/;

export type WhopUpsellResult =
  { ok: true; nextUrl: string } | { ok: false; fallbackUrl: string; pending?: boolean };

interface ChargeDeps {
  fetchImpl?: typeof fetch;
  apiKey?: string;
  find?: typeof findWhopPayment;
  save?: typeof saveWhopPayment;
  sleep?: (ms: number) => Promise<void>;
}

function fallbackFor(step: WhopUpsellStep): string {
  return whopCheckoutUrl(step) || FALLBACK_CHECKOUT;
}

function originAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return (
      isSiteHost(new URL(origin).hostname) || new URL(origin).host === new URL(request.url).host
    );
  } catch {
    return false;
  }
}

/** Charges the saved Whop card for one upsell. Any miss returns the hosted checkout URL. */
export async function handleWhopUpsellRequest(
  request: Request,
  deps: ChargeDeps = {},
): Promise<Response> {
  if (!originAllowed(request)) return Response.json({ ok: false, fallbackUrl: FALLBACK_CHECKOUT });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, fallbackUrl: FALLBACK_CHECKOUT });
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success || !isWhopUpsellStep(parsed.data.step)) {
    return Response.json({ ok: false, fallbackUrl: FALLBACK_CHECKOUT });
  }
  const step = parsed.data.step;
  const result = await chargeWhopUpsell(
    {
      step,
      paymentId: parsed.data.paymentId,
      memberId: parsed.data.memberId,
      membershipId: parsed.data.membershipId,
      email: parsed.data.email,
      search: parsed.data.search,
      ip: clientIpFromHeaders(request.headers),
    },
    deps,
  );
  return Response.json(result);
}

export async function chargeWhopUpsell(
  input: {
    step: WhopUpsellStep;
    paymentId?: string | undefined;
    memberId?: string | undefined;
    membershipId?: string | undefined;
    email?: string | undefined;
    search?: string | undefined;
    ip?: string | undefined;
  },
  deps: ChargeDeps = {},
): Promise<WhopUpsellResult> {
  const fallbackUrl = fallbackFor(input.step);
  const apiKey = deps.apiKey ?? process.env["WHOP_API_KEY"];
  if (!apiKey) return { ok: false, fallbackUrl };
  const fetchImpl = deps.fetchImpl ?? fetch;
  const find = deps.find ?? findWhopPayment;
  const save = deps.save ?? saveWhopPayment;
  const saved = await resolveSavedMethod(input, apiKey, fetchImpl, find);
  if (
    !saved?.memberId ||
    !saved.paymentMethodId ||
    !MEMBER.test(saved.memberId) ||
    !METHOD.test(saved.paymentMethodId)
  ) {
    return { ok: false, fallbackUrl };
  }
  const product = whopProduct(input.step);
  if (!product) return { ok: false, fallbackUrl };
  const next = whopUpsellNextUrl(input.step, {
    search: input.search,
    email: saved.email ?? input.email,
    memberId: saved.memberId,
    paymentId: saved.paymentId,
  });
  const returnUrl = `${SITE_URL}${next}`;
  let created: Record<string, unknown>;
  try {
    const response = await fetchImpl("https://api.whop.com/api/v1/payments", {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": `upsell-${input.step}-${saved.memberId}-${saved.paymentMethodId}-${Math.floor(Date.now() / 60000)}`,
      },
      body: JSON.stringify(chargeBody(input.step, saved, returnUrl, input.ip)),
    });
    if (!response.ok) {
      console.error(`[whop] upsell charge rejected [${response.status}]`);
      return { ok: false, fallbackUrl };
    }
    created = asRecord(await response.json()) ?? {};
  } catch (error) {
    console.error(
      "[whop] upsell charge failed",
      error instanceof Error ? error.message : "Unknown failure",
    );
    return { ok: false, fallbackUrl };
  }

  const outcome = await settle(created, apiKey, fetchImpl, deps.sleep);
  const paymentId =
    typeof outcome.payment["id"] === "string" ? outcome.payment["id"] : saved.paymentId;
  const methodId = stringField(outcome.payment, "payment_method_id") ?? saved.paymentMethodId;
  const memberId = stringField(outcome.payment, "member_id") ?? saved.memberId;
  if (MEMBER.test(memberId) && METHOD.test(methodId)) {
    await save({
      memberId,
      paymentMethodId: methodId,
      ...(paymentId ? { paymentId } : {}),
      ...(saved.email || input.email
        ? { email: (saved.email ?? input.email)?.trim().toLowerCase() }
        : {}),
    });
  }
  if (outcome.state === "action") {
    const action = actionUrl(outcome.payment);
    if (action) return { ok: true, nextUrl: action };
    return { ok: false, fallbackUrl };
  }
  // A charge Whop has accepted but not finished must not open a second checkout.
  if (outcome.state === "pending") return { ok: false, fallbackUrl, pending: true };
  if (outcome.state !== "paid") return { ok: false, fallbackUrl };
  return {
    ok: true,
    nextUrl: whopUpsellNextUrl(input.step, {
      search: input.search,
      email: saved.email ?? input.email,
      memberId,
      paymentId,
    }),
  };
}

/**
 * Charges the saved card for that upsell's current plan.
 * Whop API v1 takes `account_id` (the `biz_` id) on `POST /api/v1/payments`.
 * Older SDKs called the same field `company_id`; sending that name is refused.
 */
export function chargeBody(
  step: WhopUpsellStep,
  saved: SavedWhopPayment,
  returnUrl: string,
  ip?: string,
): Record<string, unknown> {
  const product = whopProduct(step);
  return {
    account_id: WHOP_COMPANY_ID,
    plan_id: product?.planId,
    member_id: saved.memberId,
    payment_method_id: saved.paymentMethodId,
    off_session: false,
    return_url: returnUrl,
    ...(ip ? { ip_address: ip } : {}),
    metadata: { source: "faith-upsell", step },
  };
}

async function resolveSavedMethod(
  input: {
    paymentId?: string | undefined;
    memberId?: string | undefined;
    membershipId?: string | undefined;
    email?: string | undefined;
  },
  apiKey: string,
  fetchImpl: typeof fetch,
  find: typeof findWhopPayment,
): Promise<SavedWhopPayment | null> {
  const paymentId =
    input.paymentId && LOOKUP_ID.test(input.paymentId) ? input.paymentId : undefined;
  const memberId = input.memberId && MEMBER.test(input.memberId) ? input.memberId : undefined;
  const membershipId =
    input.membershipId && MEMBERSHIP.test(input.membershipId) ? input.membershipId : undefined;
  // Email alone is not enough to charge a card. The redirect has to name the payment, member, or membership.
  if (!paymentId && !memberId && !membershipId) return null;
  if (paymentId) {
    const remote = await readPayment(paymentId, apiKey, fetchImpl);
    if (remote?.memberId && remote.paymentMethodId) return remote;
  }
  const stored = await find({
    ...(paymentId ? { paymentId } : {}),
    ...(memberId ? { memberId } : {}),
    ...(membershipId ? { membershipId } : {}),
    ...(input.email ? { email: input.email.trim().toLowerCase() } : {}),
  });
  if (stored?.memberId && stored.paymentMethodId) return stored;
  const knownMember = stored?.memberId || memberId;
  if (!knownMember) return stored;
  const listed = await listPaymentMethod(knownMember, apiKey, fetchImpl);
  if (!listed) return stored;
  return {
    ...stored,
    memberId: knownMember,
    paymentMethodId: listed,
    ...(stored?.email ? { email: stored.email } : {}),
    ...(input.email ? { email: input.email.trim().toLowerCase() } : {}),
  };
}

async function readPayment(
  paymentId: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<SavedWhopPayment | null> {
  try {
    const response = await fetchImpl(
      `https://api.whop.com/api/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) return null;
    const body = asRecord(await response.json());
    if (!body) return null;
    const memberId = firstMatch(body, MEMBER);
    const paymentMethodId = firstMatch(body, METHOD);
    const email = firstEmail(body);
    if (!memberId && !paymentMethodId) return null;
    return {
      paymentId,
      ...(memberId ? { memberId } : {}),
      ...(paymentMethodId ? { paymentMethodId } : {}),
      ...(email ? { email } : {}),
    };
  } catch {
    return null;
  }
}

async function listPaymentMethod(
  memberId: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<string | undefined> {
  try {
    const url = `https://api.whop.com/api/v1/payment_methods?member_id=${encodeURIComponent(memberId)}`;
    const response = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return undefined;
    const body = await response.json();
    return firstMatch(body, METHOD);
  } catch {
    return undefined;
  }
}

const PAID = new Set(["paid", "succeeded", "success", "completed", "complete"]);
const FAILED = new Set([
  "failed",
  "declined",
  "canceled",
  "cancelled",
  "void",
  "refunded",
  "uncollectible",
]);

async function settle(
  created: Record<string, unknown>,
  apiKey: string,
  fetchImpl: typeof fetch,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<{ state: "paid" | "failed" | "action" | "pending"; payment: Record<string, unknown> }> {
  let current = created;
  for (let attempt = 0; attempt < 8; attempt++) {
    const status = String(current["status"] ?? "").toLowerCase();
    if (PAID.has(status)) return { state: "paid", payment: current };
    if (FAILED.has(status)) return { state: "failed", payment: current };
    if (status === "requires_action" || actionUrl(current))
      return { state: "action", payment: current };
    const id = typeof current["id"] === "string" ? current["id"] : undefined;
    if (!id || attempt === 7) return { state: "pending", payment: current };
    await sleep(700);
    const next = await readRawPayment(id, apiKey, fetchImpl);
    if (next) current = next;
  }
  return { state: "pending", payment: current };
}

async function readRawPayment(
  paymentId: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetchImpl(
      `https://api.whop.com/api/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) return null;
    return asRecord(await response.json()) ?? null;
  } catch {
    return null;
  }
}

function actionUrl(payment: Record<string, unknown>): string | undefined {
  const next = payment["next_action"] ?? payment["nextAction"];
  if (typeof next === "string" && next.startsWith("https://")) return next;
  const record = asRecord(next);
  if (!record) return undefined;
  const redirect = asRecord(record["redirect_to_url"]);
  const candidates = [record["url"], record["redirect_url"], redirect?.["url"]];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.startsWith("https://")) return candidate;
  }
  return undefined;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function stringField(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === "string" && value ? value : undefined;
}

function firstEmail(value: unknown): string | undefined {
  const record = asRecord(value);
  if (!record) return undefined;
  for (const key of ["customer_email", "email"]) {
    const email = record[key];
    if (typeof email === "string" && email.includes("@")) return email.trim().toLowerCase();
  }
  for (const nested of Object.values(record)) {
    const found = firstEmail(nested);
    if (found) return found;
  }
  return undefined;
}

function firstMatch(value: unknown, pattern: RegExp, depth = 0): string | undefined {
  if (depth > 6 || value == null) return undefined;
  if (typeof value === "string") return pattern.test(value) ? value : undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = firstMatch(item, pattern, depth + 1);
      if (found) return found;
    }
    return undefined;
  }
  const record = asRecord(value);
  if (!record) return undefined;
  for (const nested of Object.values(record)) {
    const found = firstMatch(nested, pattern, depth + 1);
    if (found) return found;
  }
  return undefined;
}
