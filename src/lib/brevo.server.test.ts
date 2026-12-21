import { afterEach, describe, expect, it, vi } from "vitest";
import {
  brevoGatewayConfigured,
  brevoIdempotencyKey,
  isBrevoIdempotencyKey,
  sendBrevoGatewayEmail,
} from "./brevo.server";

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

  it("builds a stable UUID idempotency key that Brevo will accept", async () => {
    const delivery = await brevoIdempotencyKey(
      "mundpay-delivery",
      "01a295d5-ddd9-7337-bb3c-2787f4b5c008",
    );
    const again = await brevoIdempotencyKey(
      "mundpay-delivery",
      "01a295d5-ddd9-7337-bb3c-2787f4b5c008",
    );
    const recovery = await brevoIdempotencyKey(
      "mundpay-recovery",
      "01a295d5-ddd9-7337-bb3c-2787f4b5c008",
    );
    expect(isBrevoIdempotencyKey(delivery)).toBe(true);
    expect(delivery).toHaveLength(36);
    expect(again).toBe(delivery);
    expect(recovery).not.toBe(delivery);
    expect(
      isBrevoIdempotencyKey(`mundpay-delivery-01a295d5-ddd9-7337-bb3c-2787f4b5c008`),
    ).toBe(false);
    expect(isBrevoIdempotencyKey("test-recovery-order")).toBe(false);
  });

  it("treats a reused Brevo idempotency key as a successful send", async () => {
    vi.stubEnv("BREVO_API_KEY", "test-only-brevo");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      code: "duplicate_parameter",
      message: "Email for the idempotency key has already been processed",
    }), { status: 400, headers: { "Content-Type": "application/json" } })));
    const response = await sendBrevoGatewayEmail({
      subject: "Hello",
      headers: {
        idempotencyKey: await brevoIdempotencyKey("mundpay-delivery", "order-1"),
      },
    });
    expect(response.ok).toBe(true);
    expect(response.status).toBe(200);
  });
});
