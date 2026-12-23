import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  meta: vi.fn(),
  utmify: vi.fn(),
  adLookup: vi.fn(),
  email: vi.fn(),
}));

vi.mock("@/lib/meta-capi", () => ({ sendMetaConversionEvent: state.meta }));
vi.mock("@/lib/utmify-order", async (importOriginal) => {
  const original = await importOriginal<typeof import("./utmify-order")>();
  return { ...original, sendUtmifyOrder: state.utmify };
});
vi.mock("@/lib/meta-ad-lookup", () => ({ resolveAdTracking: state.adLookup }));
vi.mock("@/lib/brevo.server", () => ({
  brevoGatewayConfigured: () => true,
  sendBrevoGatewayEmail: state.email,
  brevoIdempotencyKey: async (_scope: string, orderId: string) =>
    `00000000-0000-4000-8000-${orderId
      .replace(/[^a-f0-9]/gi, "0")
      .padEnd(12, "0")
      .slice(0, 12)}`,
}));
vi.mock("@/lib/meta-signals.server", () => ({ findCheckoutSignals: async () => null }));

import { handleKashPayWebhook } from "./kashpay-fulfillment.server";
import { signKashPayBody } from "./kashpay-webhook";

const SECRET = "kashpay_test_secret_for_unit_tests_only";

async function post(body: unknown, signature?: string | null): Promise<Response> {
  const raw = JSON.stringify(body);
  return handleKashPayWebhook(
    new Request("https://jesuscristoapp2.lovable.app/api/public/kashpay-webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(signature === null
          ? {}
          : { "x-kashpay-signature": signature ?? (await signKashPayBody(raw, SECRET)) }),
      },
      body: raw,
    }),
  );
}

const paidKit = {
  event: "order.paid",
  data: {
    id: "11111111-2222-4333-8444-555555555555",
    amount: 2700,
    currency: "USD",
    status: "paid",
    offers: [
      {
        name: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)",
        price: 2700,
      },
    ],
    customer: { email: "buyer@example.test", name: "Ann" },
    tracking: { utm_campaign: "faith", utm_content: "creative" },
  },
};

describe("KashPay webhook delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("KASHPAY_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("UTMIFY_API_TOKEN", "test-only-utmify");
    state.meta.mockResolvedValue({ events_received: 1 });
    state.utmify.mockResolvedValue({ ok: true, status: 200, body: "OK" });
    state.adLookup.mockImplementation(async (tracking: Record<string, string>) => tracking);
    state.email.mockResolvedValue(new Response("OK", { status: 201 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("rejects a missing signature and delivers a recognised kit once", async () => {
    expect((await post(paidKit, null)).status).toBe(401);
    expect((await post(paidKit, "sha256=deadbeef")).status).toBe(401);
    expect((await post(paidKit)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "Purchase",
        eventId: "11111111-2222-4333-8444-555555555555",
        customData: { value: 27, currency: "USD" },
      }),
    );
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({
      platform: "KashPay",
      orderId: "11111111-2222-4333-8444-555555555555",
    });
    expect(state.email).toHaveBeenCalledOnce();
    const message = state.email.mock.calls[0]?.[0] as { htmlContent: string; subject: string };
    expect(message.subject).toContain("Seed of Faith");
    expect(message.htmlContent).toContain("The-60-Sacred-Prayers-Archangel-Michael.pdf");

    expect((await post(paidKit)).status).toBe(200);
    expect(state.email).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.utmify).toHaveBeenCalledOnce();
  });

  it("delivers the kit and both bump files, and sends the full paid amount", async () => {
    const bumped = {
      event: "order.paid",
      data: {
        id: "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
        amount: 5600,
        currency: "USD",
        status: "paid",
        offers: [
          {
            name: "Seed of Faith — Essential Blessing Kit (60 Sacred Prayers + Bonus)",
            price: 2700,
            type: "main",
          },
          {
            name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
            price: 1700,
            type: "order_bump",
          },
          {
            name: "Family & Loved Ones Blessing & Protection Prayer Pack",
            price: 1200,
            type: "order_bump",
          },
        ],
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    };
    expect((await post(bumped)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "Purchase",
        customData: { value: 56, currency: "USD" },
      }),
    );
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({
      orderId: bumped.data.id,
      commission: { totalPriceInCents: 5600 },
    });
    const message = state.email.mock.calls[0]?.[0] as {
      subject: string;
      htmlContent: string;
      attachment: { name: string }[];
    };
    expect(message.subject).toContain("Seed of Faith");
    expect(message.subject).toContain("Psalm 91 Divine Shield");
    expect(message.subject).toContain("Family & Loved Ones Blessing");
    expect(message.attachment.map((file) => file.name)).toEqual(
      expect.arrayContaining([
        "The-60-Sacred-Prayers-Archangel-Michael.pdf",
        "Psalm-91-Divine-Shield-Prayer-Pack.pdf",
        "Family-Loved-Ones-Blessing-Prayer-Pack.pdf",
      ]),
    );
    expect(message.htmlContent).toContain("/psalm-91-audios");
    expect(message.htmlContent).toContain("/family-blessing-audios");
  });

  it("delivers a separate KashPay bump order without treating it as a kit", async () => {
    const bump = {
      event: "order.paid",
      data: {
        id: "cccccccc-dddd-4eee-8fff-000000000000",
        parent_order_id: "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
        amount: 1700,
        currency: "USD",
        status: "paid",
        offers: [
          {
            name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
            price: 1700,
            type: "order_bump",
          },
        ],
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    };
    expect((await post(bump)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "UpsellPurchase",
        customData: { value: 17, currency: "USD" },
      }),
    );
    const message = state.email.mock.calls[0]?.[0] as {
      htmlContent: string;
      attachment: { name: string }[];
    };
    expect(message.attachment.map((file) => file.name)).toEqual([
      "Psalm-91-Divine-Shield-Prayer-Pack.pdf",
    ]);
    expect(message.htmlContent).toContain("/psalm-91-audios");
    expect(message.htmlContent).not.toContain("The-60-Sacred-Prayers");
  });

  it("delivers the Holy Seals upsell and notes a refund without emailing", async () => {
    const seals = {
      event: "order.paid",
      data: {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
        amount: 4700,
        currency: "USD",
        status: "paid",
        offers: [{ name: "7 Holy Seals", price: 4700 }],
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    };
    expect((await post(seals)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(
      expect.objectContaining({ eventName: "UpsellPurchase" }),
    );
    const message = state.email.mock.calls[0]?.[0] as { subject: string };
    expect(message.subject).toContain("7 Holy Seals");

    state.email.mockClear();
    expect(
      (await post({ event: "order.refunded", data: { id: seals.data.id, status: "refunded" } }))
        .status,
    ).toBe(200);
    expect(state.email).not.toHaveBeenCalled();
  });
});
