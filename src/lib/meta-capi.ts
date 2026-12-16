/**
 * Meta Conversions API (CAPI) Integration
 * Pixel ID: 29015918781408333
 */

export interface MetaConversionUserData {
  email?: string;
  /** Any format; reduced to digits and hashed before sending. */
  phone?: string;
  /** Buyer's full name; split into hashed first and last name. */
  name?: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
  fbc?: string;
  fbp?: string;
  /** Stable buyer id (the email); hashed before sending. */
  externalId?: string;
  /** Two-letter country code; hashed before sending. */
  country?: string;
}

export interface SendMetaConversionParams {
  eventName: string;
  eventSourceUrl?: string;
  userData?: MetaConversionUserData;
  customData?: Record<string, unknown>;
  eventId?: string;
}

async function sha256(v: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Name the checkout uses when the buyer gave none; it identifies nobody, so it is never sent. */
const PLACEHOLDER_NAME = "blessed friend";

async function hashed(value: string | undefined): Promise<string[] | undefined> {
  const clean = (value ?? "").trim().toLowerCase();
  return clean ? [await sha256(clean)] : undefined;
}

/** Hashed phone (digits only) and first/last name, in the form Meta matches on. */
export async function hashedIdentity(phone: string | undefined, name: string | undefined): Promise<{ ph?: string[]; fn?: string[]; ln?: string[] }> {
  const out: { ph?: string[]; fn?: string[]; ln?: string[] } = {};
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length >= 7 && digits.length <= 15) out.ph = [await sha256(digits)];
  const fullName = (name ?? "").trim().toLowerCase();
  if (fullName && fullName !== PLACEHOLDER_NAME) {
    const parts = fullName.split(/\s+/);
    const fn = await hashed(parts[0]);
    if (fn) out.fn = fn;
    const ln = parts.length > 1 ? await hashed(parts[parts.length - 1]) : undefined;
    if (ln) out.ln = ln;
  }
  return out;
}

export async function sendMetaConversionEvent({
  eventName,
  eventSourceUrl,
  userData,
  customData,
  eventId,
}: SendMetaConversionParams) {
  // Read managed credentials only during server execution; never bundle a private fallback.
  const pixelId = process.env["META_PIXEL_ID"] || "29015918781408333";
  const accessToken = process.env["META_ACCESS_TOKEN"] || process.env["META_ADS_API_KEY"];
  if (!accessToken) {
    console.error("Meta CAPI credential is not configured");
    return null;
  }
  const currentTimestamp = Math.floor(Date.now() / 1000);

  const payload = {
    data: [
      {
        event_name: eventName,
        event_time: currentTimestamp,
        action_source: "website",
        event_source_url: eventSourceUrl,
        event_id: eventId,
        user_data: {
          em: userData?.email ? [await sha256(userData.email.trim().toLowerCase())] : undefined,
          ...(await hashedIdentity(userData?.phone, userData?.name)),
          client_ip_address: userData?.clientIpAddress,
          client_user_agent: userData?.clientUserAgent,
          fbc: userData?.fbc,
          fbp: userData?.fbp,
          external_id: userData?.externalId ? [await sha256(userData.externalId.trim().toLowerCase())] : undefined,
          country: userData?.country ? [await sha256(userData.country.trim().toLowerCase())] : undefined,
        },
        custom_data: customData,
      },
    ],
  };

  try {
    const res = await fetch(
      `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    return await res.json();
  } catch (error) {
    console.error("Meta CAPI dispatch error:", error);
    return null;
  }
}
