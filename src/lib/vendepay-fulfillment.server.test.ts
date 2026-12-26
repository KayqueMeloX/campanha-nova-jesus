import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  meta: vi.fn(),
  utmify: vi.fn(),
  adLookup: vi.fn(),
  email: vi.fn(),
  loadPending: vi.fn(),
  savePending: vi.fn(),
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
vi.mock("@/lib/mundpay-pending-tracking.server", () => ({
  loadPendingTracking: state.loadPending,
  savePendingTracking: state.savePending,
}));

import { handleVendePayWebhook } from "./vendepay-fulfillment.server";
import { signVendePayBody } from "./vendepay-webhook";

const SECRET = "vendepay_test_secret_for_unit_tests_only";

async function post(
  body: unknown,
  options?: { signature?: string | null; secret?: string | null; token?: string },
): Promise<Response> {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  const secret = options?.secret === undefined ? SECRET : options.secret;
  const signature =
    options?.signature === null
      ? undefined
      : (options?.signature ?? (secret ? await signVendePayBody(raw, secret) : undefined));
  const url = options?.token
    ? `https://jesuscristoapp2.lovable.app/api/public/vendepay-webhook?token=${options.token}`
    : "https://jesuscristoapp2.lovable.app/api/public/vendepay-webhook";
  return handleVendePayWebhook(
    new Request(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(signature ? { "x-webhook-signature": signature } : {}),
      },
      body: raw,
    }),
  );
}

const paidKit = {
  event: "sale.approved",
  livemode: true,
  data: {
    transactionId: "11111111-2222-4333-8444-555555555555",
    status: "approved",
    amount: 2700,
    currency: "USD",
    productId: "673458ad-6650-4877-b402-090b5134fc03",
    productName: "Seed of Faith",
    customer: { email: "buyer@example.test", name: "Ann" },
    utmCampaign: "faith",
    utmContent: "creative",
  },
};

describe("VendePay webhook delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("VENDEPAY_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("UTMIFY_API_TOKEN", "test-only-utmify");
    state.meta.mockResolvedValue({ events_received: 1 });
    state.utmify.mockResolvedValue({ ok: true, status: 200, body: "OK" });
    state.adLookup.mockImplementation(async (tracking: Record<string, string>) => tracking);
    state.email.mockResolvedValue(new Response("OK", { status: 201 }));
    state.loadPending.mockResolvedValue(null);
    state.savePending.mockResolvedValue(undefined);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("answers a webhook test ping without delivering", async () => {
    const response = await post({
      event: "webhook.test",
      livemode: false,
      data: { message: "This is a test event.", webhookId: "wh_1" },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, test: true });
    expect(state.email).not.toHaveBeenCalled();
    expect(state.meta).not.toHaveBeenCalled();
  });

  it("rejects a missing signature and delivers a recognised kit once", async () => {
    expect((await post(paidKit, { signature: null })).status).toBe(401);
    expect((await post(paidKit, { signature: "sha256=deadbeef" })).status).toBe(401);
    expect((await post(paidKit)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "Purchase",
        eventId: "11111111-2222-4333-8444-555555555555",
        customData: { value: 27, currency: "USD" },
      }),
    );
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({
      platform: "VendePay",
      orderId: "11111111-2222-4333-8444-555555555555",
      status: "paid",
    });
    expect(state.email).toHaveBeenCalledOnce();
    const message = state.email.mock.calls[0]?.[0] as { htmlContent: string; subject: string };
    expect(message.subject).toContain("[Access Granted]");
    expect(message.subject).toContain("Seed of Faith");
    expect(message.htmlContent).toContain("The-60-Sacred-Prayers-Archangel-Michael.pdf");
    expect(message.htmlContent).toContain("/faith-app");

    expect((await post(paidKit)).status).toBe(200);
    expect(state.email).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.utmify).toHaveBeenCalledOnce();
  });

  it("delivers the kit and both bump files, and sends the full paid amount", async () => {
    const bumped = {
      event: "sale.approved",
      data: {
        transactionId: "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
        amount: 5600,
        currency: "USD",
        status: "approved",
        items: [
          {
            type: "main",
            productId: "673458ad-6650-4877-b402-090b5134fc03",
            name: "Seed of Faith",
            amount: 2700,
          },
          {
            type: "order_bump",
            productId: "d6fbe99f-1e91-49e0-b9fa-432a92a6b758",
            name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack",
            amount: 1700,
          },
          {
            type: "order_bump",
            productId: "054958dc-7df7-4d03-9439-60334f89e298",
            name: "Family & Loved Ones Blessing & Protection Prayer Pack",
            amount: 1200,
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
      orderId: bumped.data.transactionId,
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

  it("delivers each upsell and VIP tier with UpsellPurchase", async () => {
    const cases = [
      {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000097",
        productId: "36b240e7-10ed-4daa-bc7b-dc053f281ce2",
        name: "90-Day Faith & Abundance Activation Plan",
        amount: 9700,
        subject: "90-Day Faith",
      },
      {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000047",
        productId: "49b1463e-8b6c-43c4-8206-189cdba68ac8",
        name: "90-Day Faith & Abundance Activation Plan — Special Offer",
        amount: 4700,
        subject: "90-Day Faith",
      },
      {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000037",
        productId: "619d4926-765e-4316-bb19-0ed6f379b3d8",
        name: "Sanctuary VIP Lifetime Pass",
        amount: 3700,
        subject: "Sanctuary VIP Lifetime Pass",
      },
      {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000017",
        productId: "9e94d2ad-803f-4d5d-96d7-d031384e56e5",
        name: "The 7 Holy Seals — Family Prayer Study",
        amount: 4700,
        subject: "7 Holy Seals",
      },
      {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000147",
        offerId: "43d33fbe-ab76-499b-82da-5b23b0daf498",
        name: "The 40-Day Breakthrough Sanctuary",
        amount: 14700,
        subject: "40-Day Breakthrough Sanctuary",
      },
      {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000197",
        offerId: "446cc8d6-a551-47f0-8009-1b75951ce64c",
        name: "365-Day Royal Covenant & Family Vault",
        amount: 19700,
        subject: "365-Day Royal Covenant",
      },
      {
        id: "aaaaaaaa-bbbb-4ccc-8ddd-000000000297",
        offerId: "a313e399-c813-47c5-ac75-2c20ba72a612",
        name: "The Inner Circle — 1-Year VIP Blessing",
        amount: 29700,
        subject: "Inner Circle",
      },
    ] as const;

    for (const item of cases) {
      state.meta.mockClear();
      state.email.mockClear();
      expect(
        (
          await post({
            event: "sale.approved",
            data: {
              transactionId: item.id,
              status: "approved",
              amount: item.amount,
              currency: "USD",
              productId: "productId" in item ? item.productId : undefined,
              offerId: "offerId" in item ? item.offerId : undefined,
              productName: item.name,
              customer: { email: "buyer@example.test", name: "Ann" },
            },
          })
        ).status,
      ).toBe(200);
      expect(state.meta).toHaveBeenCalledWith(
        expect.objectContaining({ eventName: "UpsellPurchase" }),
      );
      const message = state.email.mock.calls[0]?.[0] as { subject: string; htmlContent: string };
      expect(message.subject).toContain(item.subject);
      expect(message.htmlContent).toContain("/faith-app");
    }
  });

  it("forwards refused, refunded and chargeback orders to UTMify without emailing", async () => {
    const base = {
      data: {
        transactionId: "cccccccc-dddd-4eee-8fff-000000000001",
        amount: 2700,
        currency: "USD",
        productId: "673458ad-6650-4877-b402-090b5134fc03",
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    };
    expect(
      (await post({ event: "sale.declined", data: { ...base.data, status: "declined" } })).status,
    ).toBe(200);
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({
      status: "refused",
      platform: "VendePay",
    });
    expect(state.email).not.toHaveBeenCalled();
    expect(state.meta).not.toHaveBeenCalled();

    state.utmify.mockClear();
    expect(
      (await post({ event: "sale.refunded", data: { ...base.data, status: "refunded" } })).status,
    ).toBe(200);
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({ status: "refunded" });
    expect(state.email).not.toHaveBeenCalled();

    state.utmify.mockClear();
    expect(
      (await post({ event: "sale.chargeback", data: { ...base.data, status: "chargeback" } }))
        .status,
    ).toBe(200);
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({ status: "chargedback" });
    expect(state.email).not.toHaveBeenCalled();
  });

  it("merges saved pre-checkout UTMs when the paid payload has none", async () => {
    state.loadPending.mockResolvedValue({
      utm_campaign: "saved-campaign",
      utm_content: "saved-ad",
    });
    const bare = {
      event: "sale.approved",
      data: {
        transactionId: "dddddddd-eeee-4fff-8000-111111111111",
        status: "approved",
        amount: 2700,
        currency: "USD",
        productId: "673458ad-6650-4877-b402-090b5134fc03",
        customer: { email: "buyer@example.test", name: "Ann" },
      },
    };
    expect((await post(bare)).status).toBe(200);
    expect(state.loadPending).toHaveBeenCalledWith("buyer@example.test");
    expect(state.utmify.mock.calls[0]?.[1]).toMatchObject({
      trackingParameters: { utm_campaign: "saved-campaign", utm_content: "saved-ad" },
    });
  });

  it("accepts a paid sale when the webhook secret is not configured yet", async () => {
    vi.stubEnv("VENDEPAY_WEBHOOK_SECRET", "");
    const open = {
      ...paidKit,
      data: { ...paidKit.data, transactionId: "eeeeeeee-ffff-4000-8000-222222222222" },
    };
    expect((await post(open, { secret: null, signature: null })).status).toBe(200);
    expect(state.email).toHaveBeenCalledOnce();
  });
});
