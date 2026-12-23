import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  meta: vi.fn(),
  utmify: vi.fn(),
  adLookup: vi.fn(),
  email: vi.fn(),
  save: vi.fn(),
  claim: vi.fn(),
  release: vi.fn(),
}));

vi.mock("@/lib/meta-capi", () => ({ sendMetaConversionEvent: state.meta }));
vi.mock("@/lib/utmify-order", async (importOriginal) => {
  const original = await importOriginal<typeof import("./utmify-order")>();
  return { ...original, sendUtmifyOrder: state.utmify, fetchWhopUtms: async () => ({}) };
});
vi.mock("@/lib/meta-ad-lookup", () => ({ resolveAdTracking: state.adLookup }));
vi.mock("@/lib/brevo.server", () => ({
  brevoGatewayConfigured: () => true,
  sendBrevoGatewayEmail: state.email,
  brevoIdempotencyKey: async (_scope: string, orderId: string) =>
    `00000000-0000-4000-8000-${orderId.replace(/[^a-f0-9]/gi, "0").padEnd(12, "0").slice(0, 12)}`,
}));
vi.mock("@/lib/whop-payment-store.server", () => ({
  saveWhopPayment: state.save,
  claimWhopFulfillment: state.claim,
  releaseWhopFulfillment: state.release,
}));
vi.mock("@/lib/meta-signals.server", () => ({ findCheckoutSignals: async () => null }));

import { handleWhopWebhook } from "./whop-fulfillment.server";

const SECRET = "ws_test_secret_for_webhook_unit_tests_only_0001";

async function sign(body: string, timestamp: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`msg_test.${timestamp}.${body}`),
  );
  let text = "";
  for (const byte of new Uint8Array(mac)) text += String.fromCharCode(byte);
  return `v1,${btoa(text)}`;
}

async function post(body: unknown, signature?: string): Promise<Response> {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  return handleWhopWebhook(
    new Request("https://jesuscristoapp2.lovable.app/api/public/whop-webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "webhook-id": "msg_test",
        "webhook-timestamp": timestamp,
        "webhook-signature": signature ?? (await sign(raw, timestamp)),
      },
      body: raw,
    }),
  );
}

describe("Whop webhook delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("WHOP_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("UTMIFY_API_TOKEN", "test-only-utmify");
    vi.stubEnv("WHOP_API_KEY", "");
    state.meta.mockResolvedValue({ events_received: 1 });
    state.utmify.mockResolvedValue({ ok: true, status: 200, body: "OK" });
    state.adLookup.mockImplementation(async (tracking: Record<string, string>) => tracking);
    state.email.mockResolvedValue(new Response("OK", { status: 201 }));
    state.save.mockResolvedValue(undefined);
    state.claim.mockResolvedValue(true);
    state.release.mockResolvedValue(undefined);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("rejects a missing signature and delivers a recognised kit once", async () => {
    expect((await post({ type: "payment.succeeded" }, "v1,not-a-signature")).status).toBe(401);
    const paid = {
      type: "payment.succeeded",
      account_id: "biz_5GhGV74BsevTjX",
      data: {
        id: "pay_kit27",
        status: "succeeded",
        product_id: "prod_gB4p8bUKTVf46",
        member_id: "mber_buyer",
        payment_method_id: "payt_card",
        customer_email: "buyer@example.test",
        user: { name: "Ann" },
        total: { amount: "27.00", currency: "usd" },
        metadata: { utm_campaign: "faith", utm_content: "creative" },
      },
    };
    expect((await post(paid)).status).toBe(200);
    expect(state.save).toHaveBeenCalledWith(
      expect.objectContaining({
        memberId: "mber_buyer",
        paymentMethodId: "payt_card",
        paymentId: "pay_kit27",
        email: "buyer@example.test",
      }),
    );
    expect(state.meta).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "Purchase",
        eventId: "pay_kit27",
        customData: { value: 27, currency: "USD" },
      }),
    );
    expect(state.utmify).toHaveBeenCalledOnce();
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({
      platform: "Whop",
      orderId: "pay_kit27",
    });
    expect(state.email).toHaveBeenCalledOnce();
    const message = state.email.mock.calls[0]?.[0] as { htmlContent: string; subject: string };
    expect(message.subject).toContain("Seed of Faith");
    expect(message.htmlContent).toContain("The-60-Sacred-Prayers-Archangel-Michael.pdf");
    expect(message.htmlContent).toContain("/faith-app?paid=true&delivery=1");
    const sent = state.email.mock.calls[0]?.[0] as {
      attachment: { name: string }[];
      headers?: { idempotencyKey: string };
    };
    expect(sent.attachment.some((file) => file.name === "The-60-Sacred-Prayers-Archangel-Michael.pdf")).toBe(
      true,
    );
    expect(sent.headers?.idempotencyKey).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("reports a Holy Seals payment as an upsell, not the $47 kit", async () => {
    const paid = {
      type: "payment.succeeded",
      data: {
        id: "pay_seals",
        product_id: "prod_bVX9OYkaHJvH3",
        customer_email: "buyer@example.test",
        total: 47,
      },
    };
    expect((await post(paid)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(
      expect.objectContaining({ eventName: "UpsellPurchase", eventId: "pay_seals" }),
    );
    const message = state.email.mock.calls[0]?.[0] as { subject: string };
    expect(message.subject).toContain("7 Holy Seals");
    expect(message.subject).not.toContain("120 Sacred");
  });
});
