import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

const VIDEO = "public/media/friend-offer-vsl.mp4";
const POSTER = "public/media/friend-offer-vsl-cover.jpg";
const VIDEO_SRC = "/media/friend-offer-vsl.mp4";
const POSTER_SRC = "/media/friend-offer-vsl-cover.jpg";

describe("offer page VSL", () => {
  it("keeps the reconstructed static video in the repo, not an LFS pointer", () => {
    const bytes = readFileSync(VIDEO);
    expect(statSync(VIDEO).size).toBe(42048028);
    expect(bytes.subarray(0, 64).includes(Buffer.from("ftyp"))).toBe(true);
    expect(bytes.toString("utf8", 0, 80)).not.toContain("git-lfs");
    expect(statSync(POSTER).size).toBeGreaterThan(1000);
  });

  it("points the React offer page at the new video and 90-second pitch", () => {
    const offerRoute = readFileSync("src/routes/offer.tsx", "utf8");
    expect(offerRoute).toContain(VIDEO_SRC);
    expect(offerRoute).toContain(POSTER_SRC);
    expect(offerRoute).toContain("OFFER_PITCH_REVEAL_SECONDS = 90");
    expect(offerRoute).toContain("VENDEPAY_PAYMENTS_COPY");
    expect(offerRoute).toContain("offerCheckoutPath");
    expect(offerRoute).not.toContain("offer-message.mp4");
    expect(offerRoute).not.toContain("offer-message-cover.jpg");

    for (const file of ["public/offer.html", "public/offer/index.html"]) {
      const html = readFileSync(file, "utf8");
      expect(html).toContain(`src="${VIDEO_SRC}"`);
      expect(html).toContain(`poster="${POSTER_SRC}"`);
      expect(html).not.toContain("offer-message.mp4");
    }
  });
});
