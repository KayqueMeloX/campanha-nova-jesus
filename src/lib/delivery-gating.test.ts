import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DOWNLOAD_TTL_SECONDS, gatingSecret, isEbookFile, isPublicEbookPath, memberToken, signedDownloadPath, verifyDownload, verifyMemberToken } from "./delivery-gating";

const SECRET = "test-only-download-signing-secret-000001";
const NOW = 1_800_000_000_000;
const FILE = "The-60-Sacred-Prayers-Archangel-Michael.pdf";
const parts = (link: string) => { const q = new URL(link, "https://example.test").searchParams; return { file: q.get("f") ?? "", exp: q.get("exp"), sig: q.get("sig") }; };

describe("delivery gating flag", () => {
  beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); });
  afterEach(() => { vi.restoreAllMocks(); });
  it("is off by default and for anything but an explicit on", () => {
    expect(gatingSecret({})).toBeNull();
    expect(gatingSecret({ DELIVERY_GATING: "false", DOWNLOAD_SIGNING_SECRET: SECRET })).toBeNull();
    expect(gatingSecret({ DELIVERY_GATING: "", DOWNLOAD_SIGNING_SECRET: SECRET })).toBeNull();
  });
  it("stays off without a signing secret, so buyers never lose access to a half-configured site", () => {
    expect(gatingSecret({ DELIVERY_GATING: "true" })).toBeNull();
  });
  it("is on with the flag and the secret", () => {
    expect(gatingSecret({ DELIVERY_GATING: "true", DOWNLOAD_SIGNING_SECRET: SECRET })).toBe(SECRET);
  });
});

describe("signed downloads", () => {
  it("accepts its own link until it expires after 7 days", async () => {
    const link = parts(await signedDownloadPath(FILE, SECRET, NOW));
    expect(Number(link.exp)).toBe(Math.floor(NOW / 1000) + DOWNLOAD_TTL_SECONDS);
    expect(await verifyDownload(link, SECRET, NOW)).toBe(true);
    expect(await verifyDownload(link, SECRET, NOW + (DOWNLOAD_TTL_SECONDS - 5) * 1000)).toBe(true);
    expect(await verifyDownload(link, SECRET, NOW + (DOWNLOAD_TTL_SECONDS + 5) * 1000)).toBe(false);
  });
  it("rejects another file, a changed expiry, a wrong secret and a missing signature", async () => {
    const link = parts(await signedDownloadPath(FILE, SECRET, NOW));
    expect(await verifyDownload({ ...link, file: "The-240-Sacred-Prayers-Archangel-Michael.pdf" }, SECRET, NOW)).toBe(false);
    expect(await verifyDownload({ ...link, exp: String(Number(link.exp) + 1) }, SECRET, NOW)).toBe(false);
    expect(await verifyDownload(link, "another-secret-another-secret-0001", NOW)).toBe(false);
    expect(await verifyDownload({ ...link, sig: null }, SECRET, NOW)).toBe(false);
  });
  it("only names plain PDF files", () => {
    expect(isEbookFile(FILE)).toBe(true);
    for (const bad of ["../secret.pdf", "a/b.pdf", "guide.txt", "", ".pdf"]) expect(isEbookFile(bad)).toBe(false);
  });
  it("recognises the public guide paths that gating closes", () => {
    expect(isPublicEbookPath(`/media/ebooks/${FILE}`)).toBe(true);
    expect(isPublicEbookPath(`/2/media/ebooks/${FILE}`)).toBe(true);
    expect(isPublicEbookPath("/media/audio/psalm-91-spoken-over-you.mp3")).toBe(false);
    expect(isPublicEbookPath("/media/prayers-data.js")).toBe(false);
  });
});

describe("members token", () => {
  it("opens the app only with a token signed by this site", async () => {
    const token = await memberToken(SECRET, NOW);
    expect(await verifyMemberToken(token, SECRET, NOW)).toBe(true);
    expect(await verifyMemberToken(token, "another-secret-another-secret-0001", NOW)).toBe(false);
    expect(await verifyMemberToken(`${token}0`, SECRET, NOW)).toBe(false);
    for (const none of ["", null, undefined, "true", "paid"]) expect(await verifyMemberToken(none, SECRET, NOW)).toBe(false);
  });
});
