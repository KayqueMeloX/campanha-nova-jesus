/**
 * Delivery gating: signed, expiring download links and members-app tokens.
 * Off unless DELIVERY_GATING is "true" AND DOWNLOAD_SIGNING_SECRET exists, so a half-configured
 * project keeps today's public delivery and no paying buyer loses access. See docs/DELIVERY_GATING.md.
 */
export const DOWNLOAD_TTL_SECONDS = 7 * 24 * 60 * 60;
/** Members access is a lifetime product: the token outlives any realistic use. */
export const MEMBER_TTL_SECONDS = 3650 * 24 * 60 * 60;
export const EBOOK_BUCKET = "ebooks";

export interface GatingEnv { DELIVERY_GATING?: string | undefined; DOWNLOAD_SIGNING_SECRET?: string | undefined }

/** Reads the two settings; call inside a handler, never at module scope. */
export function readGatingEnv(): GatingEnv {
  return { DELIVERY_GATING: process.env["DELIVERY_GATING"], DOWNLOAD_SIGNING_SECRET: process.env["DOWNLOAD_SIGNING_SECRET"] };
}

/** The signing secret when gating is on and usable, otherwise null (gating off). */
export function gatingSecret(env: GatingEnv): string | null {
  const flag = (env.DELIVERY_GATING ?? "").trim().toLowerCase();
  if (flag !== "true" && flag !== "1" && flag !== "on") return null;
  const secret = env.DOWNLOAD_SIGNING_SECRET ?? "";
  if (secret.length < 16) {
    console.error("[delivery] DELIVERY_GATING is on but DOWNLOAD_SIGNING_SECRET is missing; delivery stays public");
    return null;
  }
  return secret;
}

/** Only plain PDF names: no folders, no traversal. */
export function isEbookFile(file: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9-]{0,120}\.pdf$/.test(file);
}

/** Public paths of the guides, including the legacy /2/ copy. */
export function isPublicEbookPath(pathname: string): boolean {
  return /^\/(?:2\/)?media\/ebooks\/[^/]+\.pdf$/i.test(pathname);
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares without an early exit on the first different character. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const nowSeconds = (now: number) => Math.floor(now / 1000);

export function signDownload(file: string, exp: number, secret: string): Promise<string> {
  return hmacHex(secret, `download:${file}:${exp}`);
}

/** Site-relative signed link, valid for 7 days. */
export async function signedDownloadPath(file: string, secret: string, now: number = Date.now()): Promise<string> {
  const exp = nowSeconds(now) + DOWNLOAD_TTL_SECONDS;
  return `/api/public/download?f=${encodeURIComponent(file)}&exp=${exp}&sig=${await signDownload(file, exp, secret)}`;
}

export async function verifyDownload(input: { file: string; exp: string | null; sig: string | null }, secret: string, now: number = Date.now()): Promise<boolean> {
  const exp = Number(input.exp);
  if (!isEbookFile(input.file) || !input.sig || !Number.isInteger(exp) || exp < nowSeconds(now)) return false;
  // A link cannot claim a longer life than the one we issue.
  if (exp > nowSeconds(now) + DOWNLOAD_TTL_SECONDS + 60) return false;
  return sameText(await signDownload(input.file, exp, secret), input.sig);
}

/** Token that opens the members app, placed in the delivery email and confirmation pages. */
export async function memberToken(secret: string, now: number = Date.now()): Promise<string> {
  const exp = nowSeconds(now) + MEMBER_TTL_SECONDS;
  return `${exp}.${await hmacHex(secret, `member:${exp}`)}`;
}

export async function verifyMemberToken(token: string | null | undefined, secret: string, now: number = Date.now()): Promise<boolean> {
  const [expText, sig] = (token ?? "").split(".");
  const exp = Number(expText);
  if (!sig || !Number.isInteger(exp) || exp < nowSeconds(now)) return false;
  return sameText(await hmacHex(secret, `member:${exp}`), sig);
}
