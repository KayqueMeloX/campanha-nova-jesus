import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accessEmailSchema, accessEmails, claimAccessEmailSend, clearAccessEmailSends, publicOriginForAccessEmail, releaseAccessEmailSend, tierForAccessEmail } from "./access-email";
import { SITE_URL } from "./site";

describe("access email", () => {
  it("builds the two fixed thank-you messages for a kit and nothing the buyer can rewrite", () => {
    const tier = tierForAccessEmail("47");
    expect(tier?.count).toBe(120);
    expect(tier?.title).toContain("120 Sacred Prayers");
    const messages = accessEmails({ email: "buyer@example.test", tier: tier!, origin: SITE_URL });
    expect(messages.map((message) => message.subject)).toEqual([
      `[Access Granted] ${tier?.title} — Archangel Michael`,
      "[Your App Access] Welcome to My Faith Sanctuary - Login Credentials",
    ]);
    expect(messages[0]?.htmlContent).toContain("Prayer for the Heavenly Shield of Archangel Michael");
    expect(messages[0]?.htmlContent).toContain("jesuscristoapp2.lovable.app/faith-app");
    expect(messages[0]?.attachment?.[0]?.name).toBe("The-120-Sacred-Prayers-Archangel-Michael.pdf");
    expect(messages[0]?.to[0]?.name).toBe("Blessed Friend");
    expect(messages[1]?.to[0]?.name).toBe("Blessed Member");
    const keyPrefix = ["xkey", "sib"].join("");
    const brevoHost = ["api", "brevo.com"].join(".");
    expect(JSON.stringify(messages)).not.toContain(keyPrefix);
    expect(JSON.stringify(messages)).not.toContain(brevoHost);
  });

  it("uses a buyer name only as the recipient name", () => {
    const tier = tierForAccessEmail("27");
    const [guide] = accessEmails({ email: "buyer@example.test", name: "Mary", tier: tier!, origin: SITE_URL });
    expect(guide?.to[0]?.name).toBe("Mary");
    expect(guide?.htmlContent).toContain("Hello, blessed friend!");
  });

  it("escapes an address so it cannot change the email HTML", () => {
    const tier = tierForAccessEmail("27")!;
    const [guide] = accessEmails({ email: "a&b@example.test", tier, origin: SITE_URL });
    expect(guide?.htmlContent).toContain("a&amp;b@example.test");
    expect(guide?.htmlContent).not.toContain("a&b@example.test");
  });

  it("rejects a payload that tries to choose the message", () => {
    expect(accessEmailSchema.safeParse({ email: "buyer@example.test", tier: "27", htmlContent: "<p>hi</p>", subject: "Other" }).success).toBe(false);
    expect(accessEmailSchema.safeParse({ email: "not-an-email", tier: "27" }).success).toBe(false);
    expect(accessEmailSchema.safeParse({ email: "buyer@example.test", tier: "999" }).success).toBe(false);
    expect(accessEmailSchema.safeParse({ email: "buyer@example.test", tier: "27" }).success).toBe(true);
  });

  it("keeps links on this site, including when the page is opened on localhost", () => {
    expect(publicOriginForAccessEmail("http://localhost:8080")).toBe(SITE_URL);
    expect(publicOriginForAccessEmail("https://jesuscristoapp.com")).toBe("https://jesuscristoapp.com");
    expect(publicOriginForAccessEmail("https://evil.example")).toBe(SITE_URL);
  });

  it("ignores a repeat send for the same address inside the window", () => {
    clearAccessEmailSends();
    expect(claimAccessEmailSend("buyer@example.test", 1_000)).toBe(true);
    expect(claimAccessEmailSend("buyer@example.test", 1_000 + 60_000)).toBe(false);
    releaseAccessEmailSend("buyer@example.test");
    expect(claimAccessEmailSend("buyer@example.test", 1_000 + 60_000)).toBe(true);
    clearAccessEmailSends();
  });

  it("preview prayers match the reader file", () => {
    const source = readFileSync("public/media/prayers-data.js", "utf8");
    const start = source.indexOf("var PRAYERS = ");
    const end = source.indexOf("];", start);
    const prayers = JSON.parse(source.slice(start + "var PRAYERS = ".length, end + 1)) as { title: string }[];
    const tier = tierForAccessEmail("100")!;
    const html = accessEmails({ email: "buyer@example.test", tier, origin: SITE_URL })[0]?.htmlContent ?? "";
    for (const prayer of prayers.slice(0, 10)) expect(html).toContain(prayer.title);
    expect(html).not.toContain(prayers[10]?.title);
  });
});
