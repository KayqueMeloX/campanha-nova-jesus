const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

/** True when the server has a Brevo v3 API key. No Lovable connector is required. */
export function brevoGatewayConfigured(): boolean {
  return Boolean(process.env["BREVO_API_KEY"]);
}

function redact(value: string): string {
  const key = process.env["BREVO_API_KEY"];
  const hidden = key ? value.split(key).join("[redacted]") : value;
  return hidden.replace(/xkeysib-[A-Za-z0-9_-]+/g, "[redacted]");
}

/** Status plus Brevo's error code and message. The API key is never included. */
async function brevoErrorDetail(response: Response): Promise<string> {
  try {
    const body = await response.json() as { code?: unknown; message?: unknown };
    const code = typeof body.code === "string" || typeof body.code === "number" ? String(body.code) : "";
    const message = typeof body.message === "string" ? body.message : "";
    return [redact(code), redact(message)].filter(Boolean).join(" ");
  } catch {
    return "";
  }
}

/**
 * Sends one message with the server's Brevo key.
 * The key is read from BREVO_API_KEY and is never returned to the caller.
 */
export async function sendBrevoGatewayEmail(message: unknown, signal?: AbortSignal): Promise<Response> {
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
    const detail = await brevoErrorDetail(response);
    console.error(`[brevo] send failed [${response.status}]${detail ? ` ${detail}` : ""}`);
    return new Response(null, { status: response.status });
  }
  return response;
}
