import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("funnel branding matches My Faith Sanctuary", () => {
  it.each([
    ["src/routes/offer.tsx", "Your Divine Manifestation Script — My Faith Sanctuary"],
    ["src/routes/faith-app.tsx", "Members Area | My Faith Sanctuary"],
    ["src/routes/app.tsx", "Members Area | My Faith Sanctuary"],
    ["src/routes/membros.tsx", "Área de Membros | My Faith Sanctuary"],
    ["src/routes/entregavel.tsx", "Entregável | My Faith Sanctuary"],
    ["src/routes/privacy.tsx", "Privacy Policy — My Faith Sanctuary"],
    ["src/routes/refund.tsx", "Refund Policy — My Faith Sanctuary"],
    ["src/routes/support.tsx", "Customer Support — My Faith Sanctuary"],
    ["src/routes/terms.tsx", "Terms of Use — My Faith Sanctuary"],
  ])("%s uses the live JC brand title", (file, title) => {
    const source = readFileSync(file, "utf8");
    expect(source).toContain(title);
    expect(source).not.toContain("Plan Faith");
  });

  it("keeps VendePay as the offer and upsell processor copy", () => {
    expect(readFileSync("src/routes/offer.tsx", "utf8")).toContain("VENDEPAY_PAYMENTS_COPY");
    expect(readFileSync("src/components/upsell/UpsellShell.tsx", "utf8")).toContain("VENDEPAY_PAYMENTS_COPY");
    expect(readFileSync("src/routes/offer.tsx", "utf8")).toContain("offerCheckoutPath");
  });
});
