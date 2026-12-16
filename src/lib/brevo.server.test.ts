import { afterEach, describe, expect, it, vi } from "vitest";
import { brevoGatewayConfigured, sendBrevoGatewayEmail } from "./brevo.server";

describe("Brevo direct send", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("is configured with only the Brevo key", () => {
    vi.stubEnv("BREVO_API_KEY", "");
    vi.stubEnv("LOVABLE_API_KEY", "test-only-gateway");
    expect(brevoGatewayConfigured()).toBe(false);
    vi.stubEnv("BREVO_API_KEY", "test-only-brevo");
    vi.stubEnv("LOVABLE_API_KEY", "");
    expect(brevoGatewayConfigured()).toBe(true);
  });

  it("logs the Brevo status, code and message without the key", async () => {
    const secret = "test-only-brevo-secret";
    vi.stubEnv("BREVO_API_KEY", secret);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      code: "unauthorized",
      message: `Key not found ${secret}`,
    }), { status: 401, headers: { "Content-Type": "application/json" } })));
    const response = await sendBrevoGatewayEmail({ subject: "Hello" });
    expect(response.status).toBe(401);
    const logged = vi.mocked(console.error).mock.calls.map((call) => call.join(" ")).join("\n");
    expect(logged).toContain("[brevo] send failed [401]");
    expect(logged).toContain("unauthorized");
    expect(logged).toContain("Key not found");
    expect(logged).not.toContain(secret);
    expect(logged).not.toContain("xkeysib-");
  });
});
