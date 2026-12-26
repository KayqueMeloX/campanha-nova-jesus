const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

/** Brevo accepts idempotencyKey only as a 36-character UUID. */
const BREVO_IDEMPOTENCY_KEY =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type BrevoIdempotencyScope =
  | "mundpay-delivery"
  | "mundpay-recovery"
  | "whop-delivery"
  | "kashpay-delivery"
  | "vendepay-delivery";

/** True when the server has a Brevo v3 API key. No Lovable connector is required. */
export function brevoGatewayConfigured(): boolean {
  return Boolean(process.env["BREVO_API_KEY"]);
}

export function isBrevoIdempotencyKey(value: unknown): value is string {
  return typeof value === "string" && BREVO_IDEMPOTENCY_KEY.test(value);
}

/**
 * Stable UUID for one Mundpay email. Delivery and recovery use different scopes so a
 * refused order that later pays cannot collide inside Brevo's 30-minute TTL.
 */
export async function brevoIdempotencyKey(
  scope: BrevoIdempotencyScope,
  orderId: string,
): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${scope}:${orderId}`)),
  );
  digest[6] = ((digest[6] ?? 0) & 0x0f) | 0x50;
  digest[8] = ((digest[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(digest.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function redact(value: string): string {
  const key = process.env["BREVO_API_KEY"];
  const hidden = key ? value.split(key).join("[redacted]") : value;
  return hidden.replace(/xkeysib-[A-Za-z0-9_-]+/g, "[redacted]");
}

interface BrevoErrorBody {
  code: string;
  message: string;
  detail: string;
}

/** Status plus Brevo's error code and message. The API key is never included. */
async function readBrevoError(response: Response): Promise<BrevoErrorBody> {
  try {
    const body = (await response.json()) as { code?: unknown; message?: unknown };
    const code =
      typeof body.code === "string" || typeof body.code === "number"
        ? redact(String(body.code))
        : "";
    const message = typeof body.message === "string" ? redact(body.message) : "";
    return { code, message, detail: [code, message].filter(Boolean).join(" ") };
  } catch {
    return { code: "", message: "", detail: "" };
  }
}

/**
 * Sends one message with the server's Brevo key.
 * The key is read from BREVO_API_KEY and is never returned to the caller.
 */
export async function sendBrevoGatewayEmail(
  message: unknown,
  signal?: AbortSignal,
): Promise<Response> {
  const brevoKey = process.env["BREVO_API_KEY"];
  if (!brevoKey) throw new Error("Email is not configured");
  const response = await fetch(BREVO_URL, {
    method: "POST",
    ...(signal ? { signal } : {}),
    headers: {
      "api-key": brevoKey,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(message),
  });
  if (!response.ok) {
    const error = await readBrevoError(response);
    // A reused UUID means Brevo already accepted this email inside the TTL.
    if (response.status === 400 && error.code === "duplicate_parameter") {
      console.log("[brevo] duplicate idempotency key; email already accepted");
      return new Response(null, { status: 200 });
    }
    console.error(
      `[brevo] send failed [${response.status}]${error.detail ? ` ${error.detail}` : ""}`,
    );
    return new Response(null, { status: response.status });
  }
  return response;
}
