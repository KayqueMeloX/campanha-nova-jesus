import { z } from "zod";

// Mundpay sends null for absent optional fields, so secondary fields accept null or undefined.
const cents = z.union([z.number(), z.string().regex(/^\d+(?:\.\d+)?$/)])
  .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0);
/** Numbers and booleans become strings; overlong strings are cut instead of rejected. */
const text = (max: number) => z.preprocess((value) => {
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "string") return value.length > max ? value.slice(0, max) : value;
  return value;
}, z.string().max(max).nullish());

const offerSchema = z.object({
  id: text(100),
  name: text(500),
  price: cents.nullish(),
  type: text(40),
  sku: text(100),
}).passthrough();

/** Nested tracking values are dropped. Scalars are stored as short strings. */
function trackingInput(value: unknown): unknown {
  if (value == null || typeof value !== "object" || Array.isArray(value)) return value;
  const out: Record<string, string | null> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item == null) out[key] = null;
    else if (typeof item === "number" || typeof item === "boolean") out[key] = String(item);
    else if (typeof item === "string") out[key] = item.length > 2000 ? item.slice(0, 2000) : item;
  }
  return out;
}

const saleSchema = z.object({
  id: z.preprocess((value) => {
    const textValue = typeof value === "number" || typeof value === "boolean" ? String(value) : value;
    return typeof textValue === "string" ? textValue.trim().slice(0, 100) : textValue;
  }, z.string().min(1).max(100)),
  status: text(60),
  event_type: text(60),
  amount: cents.nullish(),
  currency: z.string().regex(/^[A-Za-z]{3}$/).nullish(),
  customer: z.object({
    email: text(254),
    name: text(200),
    phone: text(50),
  }).passthrough(),
  offers: z.array(offerSchema).max(30).nullish().transform((value) => value ?? []),
  tracking: z.preprocess(trackingInput, z.record(z.union([z.string().max(2000), z.null()])).nullish()),
}).passthrough();

/** Accept the documented flat payload and the previously supported data envelope. */
export const mundpayWebhookSchema = z.union([
  saleSchema.refine((body) => Boolean(body.status || body.event_type)),
  z.object({ event: text(60), data: saleSchema })
    .refine((body) => Boolean(body.data.status || body.data.event_type || body.event)),
]);

const deliverableEmail = z.string().trim().email().max(254);

/** True when the address is safe to hand to Brevo. An unusable address must not drop the sale. */
export function isDeliverableEmail(value: string): boolean {
  return deliverableEmail.safeParse(value).success;
}

/** Paths and messages only. Union branches are included; payload values are not. */
export function describeZodIssues(error: z.ZodError): unknown[] {
  const walk = (issues: z.ZodIssue[]): unknown[] => issues.map((issue) => {
    const unionErrors = (issue as { unionErrors?: { issues: z.ZodIssue[] }[] }).unionErrors;
    return {
      path: issue.path.join("."),
      code: issue.code,
      message: issue.message,
      ...(unionErrors ? { unionErrors: unionErrors.map((branch) => walk(branch.issues)) } : {}),
    };
  });
  return walk(error.issues);
}

/** A sale we can still record when a secondary field fails validation. */
export function payloadHasOrderIdentity(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const root = body as Record<string, unknown>;
  const nested = root["data"] && typeof root["data"] === "object" ? root["data"] as Record<string, unknown> : undefined;
  const source = nested ?? root;
  const id = source["id"];
  const status = source["status"] ?? source["event_type"] ?? root["event"];
  const present = (value: unknown) => (typeof value === "string" && value.trim() !== "") || typeof value === "number";
  return present(id) && present(status);
}

/**
 * Mundpay offers no signing secret. When MUNDPAY_WEBHOOK_SECRET is configured the
 * ?token= URL credential is enforced; otherwise the strictly validated payload is accepted.
 */
export async function authorizeMundpayWebhook(
  request: Request,
  secret: string | undefined,
): Promise<Response | null> {
  if (!secret) return null;
  const supplied = new URL(request.url).searchParams.get("token");
  if (!supplied || supplied.length > 512) {
    return new Response("Unauthorized", { status: 401 });
  }
  // Compare fixed-length digests without an early mismatch exit.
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
  return difference === 0 ? null : new Response("Unauthorized", { status: 401 });
}