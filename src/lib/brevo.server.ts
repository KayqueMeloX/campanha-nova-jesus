const GATEWAY_URL = "https://connector-gateway.lovable.dev/brevo/smtp/email";

/** True when both secrets the Lovable Brevo connector needs are present. */
export function brevoGatewayConfigured(): boolean {
  return Boolean(process.env["LOVABLE_API_KEY"] && process.env["BREVO_API_KEY"]);
}

/**
 * Sends one message through the Lovable Brevo connector.
 * The API key is read from server secrets and is never returned to the caller.
 */
export async function sendBrevoGatewayEmail(message: unknown): Promise<Response> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const brevoKey = process.env["BREVO_API_KEY"];
  if (!lovableKey || !brevoKey) throw new Error("Email is not configured");
  return fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": brevoKey,
    },
    body: JSON.stringify(message),
  });
}
