import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { brevoIdempotencyKey, isBrevoIdempotencyKey } from "@/lib/brevo.server";

interface WebhookConfig {
  server: { handlers: { POST: (context: { request: Request }) => Promise<Response> } };
}
const state = vi.hoisted(() => ({
  config: undefined as WebhookConfig | undefined,
  meta: vi.fn(),
  utmify: vi.fn(),
  adLookup: vi.fn(),
  recovery: vi.fn(),
  closeRecovery: vi.fn(),
  recordOrder: vi.fn(),
  claimDelivery: vi.fn(),
  releaseDelivery: vi.fn(),
  findSignals: vi.fn(),
  savePending: vi.fn(),
  loadPending: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: WebhookConfig) => { state.config = config; return config; },
}));
vi.mock("@/lib/meta-capi", () => ({ sendMetaConversionEvent: state.meta }));
vi.mock("@/lib/utmify-order", async (importOriginal) => {
  const original = await importOriginal<typeof import("./utmify-order")>();
  return { ...original, sendUtmifyOrder: state.utmify };
});
vi.mock("@/lib/meta-ad-lookup", () => ({ resolveAdTracking: state.adLookup }));
vi.mock("@/lib/mundpay-recovery.server", () => ({ sendMundpayRecovery: state.recovery, closeMundpayRecovery: state.closeRecovery }));
vi.mock("@/lib/meta-signals.server", () => ({ findCheckoutSignals: state.findSignals }));
vi.mock("@/lib/delivery-access.server", () => ({
  recordDeliveryOrder: state.recordOrder,
  claimPaidDelivery: state.claimDelivery,
  releasePaidDelivery: state.releaseDelivery,
}));
vi.mock("@/lib/mundpay-pending-tracking.server", () => ({
  savePendingTracking: state.savePending,
  loadPendingTracking: state.loadPending,
}));
import "@/routes/api/public/mundpay-webhook";

const sharedToken = "test-only-mundpay-shared-token-00000001";
const sale = {
  id: "01a20f28-5c62-7096-b0dc-ad271dfb3b93",
  status: "paid", amount: 2700, currency: "USD",
  customer: { email: "buyer@example.test", name: "Buyer" },
  offers: [{ price: 2700, type: "principal" }],
  tracking: { utm_campaign: "test-campaign", utm_content: "test-creative" },
};
async function deliver(body: unknown, token = sharedToken): Promise<Response> {
  const handler = state.config?.server.handlers.POST;
  if (!handler) throw new Error("Webhook handler was not registered");
  return handler({ request: new Request(`https://example.test/api/public/mundpay-webhook?token=${token}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }) });
}

describe("Mundpay postback delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("MUNDPAY_WEBHOOK_SECRET", sharedToken);
    vi.stubEnv("MUNDPAY_API_KEY", "");
    vi.stubEnv("DELIVERY_GATING", "");
    state.recordOrder.mockResolvedValue(undefined);
    state.claimDelivery.mockResolvedValue(true);
    state.releaseDelivery.mockResolvedValue(undefined);
    state.findSignals.mockResolvedValue(null);
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.stubEnv("UTMIFY_API_TOKEN", "test-only-utmify");
    vi.stubEnv("UTMIFYAPIBMGRINGA", "");
    vi.stubEnv("LOVABLE_API_KEY", "test-only-gateway");
    vi.stubEnv("BREVO_API_KEY", "test-only-brevo");
    state.meta.mockResolvedValue({ events_received: 1 });
    state.utmify.mockResolvedValue({ ok: true, status: 200, body: "OK" });
    state.adLookup.mockImplementation(async (tracking: Record<string, string>) => tracking);
    state.recovery.mockResolvedValue(undefined);
    state.closeRecovery.mockResolvedValue(undefined);
    state.savePending.mockResolvedValue(undefined);
    state.loadPending.mockResolvedValue(null);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("OK", { status: 201 })));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("delivers a $27 sale to Meta and Brevo and UTMify with the same order id", async () => {
    expect((await deliver(sale)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({
      eventName: "Purchase", eventId: sale.id, customData: { value: 27, currency: "USD" },
    }));
    expect(state.utmify).toHaveBeenCalledOnce();
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      orderId: sale.id, platform: "Mundpay", status: "paid",
      products: [expect.objectContaining({ name: "Seed of Faith" })],
      trackingParameters: expect.objectContaining({ utm_campaign: "test-campaign", utm_content: "test-creative" }),
    }));
    const firstEmail = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { subject: string };
    expect(firstEmail.subject).toContain("Seed of Faith");
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith("https://api.brevo.com/v3/smtp/email", expect.objectContaining({
      method: "POST", body: expect.stringContaining('"email":"buyer@example.test"'),
    }));
    const request = vi.mocked(fetch).mock.calls[0]?.[1];
    const email = JSON.parse(String(request?.body)) as {
      sender: { email: string };
      headers?: { idempotencyKey?: string };
    };
    expect(email.sender.email).toBe("support.fakko.solutions@gmail.com");
    expect(isBrevoIdempotencyKey(email.headers?.idempotencyKey)).toBe(true);
    expect(email.headers?.idempotencyKey).toBe(
      await brevoIdempotencyKey("mundpay-delivery", sale.id),
    );
    expect(email.headers?.idempotencyKey).not.toBe(`mundpay-delivery-${sale.id}`);
  });
  it("sends a UUID idempotency key even when the Mundpay order id is not a UUID", async () => {
    expect((await deliver({ ...sale, id: "combo-4400" })).status).toBe(200);
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as {
      headers?: { idempotencyKey?: string };
    };
    expect(isBrevoIdempotencyKey(email.headers?.idempotencyKey)).toBe(true);
    expect(email.headers?.idempotencyKey).toBe(
      await brevoIdempotencyKey("mundpay-delivery", "combo-4400"),
    );
  });
  it("releases the delivery claim when Brevo rejects the email", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({
      code: "invalid_parameter", message: "idempotencyKey is not valid",
    }), { status: 400, headers: { "Content-Type": "application/json" } }));
    expect((await deliver(sale)).status).toBe(200);
    expect(state.releaseDelivery).toHaveBeenCalledWith(sale.id);
  });
  it("keeps the delivery claim when Brevo reports the idempotency key was already used", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({
      code: "duplicate_parameter", message: "Email for the idempotency key has already been processed",
    }), { status: 400, headers: { "Content-Type": "application/json" } }));
    expect((await deliver(sale)).status).toBe(200);
    expect(state.releaseDelivery).not.toHaveBeenCalled();
  });
  it("uses the saved BM token when the standard UTMify token is absent", async () => {
    vi.stubEnv("UTMIFY_API_TOKEN", "");
    vi.stubEnv("UTMIFYAPIBMGRINGA", "test-only-bm-token");
    expect((await deliver(sale)).status).toBe(200);
    expect(state.utmify).toHaveBeenCalledWith("test-only-bm-token", expect.objectContaining({ orderId: sale.id }));
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("prefers the standard token when both UTMify tokens exist", async () => {
    vi.stubEnv("UTMIFYAPIBMGRINGA", "test-only-bm-token");
    await deliver(sale);
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({ orderId: sale.id }));
  });
  it("still emails the products when UTMify is unavailable", async () => {
    state.utmify.mockRejectedValue(new Error("UTMify unavailable"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await deliver(sale)).status).toBe(200);
    expect(fetch).toHaveBeenCalledWith("https://api.brevo.com/v3/smtp/email", expect.objectContaining({ method: "POST" }));
  });
  it("sends UTMify the ad id recovered for a sale that arrived with only the ad name", async () => {
    state.adLookup.mockResolvedValue({ utm_campaign: "test-campaign|111222333444", utm_content: "test-creative|555666777888" });
    expect((await deliver(sale)).status).toBe(200);
    expect(state.adLookup).toHaveBeenCalledWith(sale.tracking);
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      trackingParameters: expect.objectContaining({ utm_campaign: "test-campaign|111222333444", utm_content: "test-creative|555666777888" }),
    }));
  });
  it("delivers the $37 lifetime pass without confusing it with a prayer kit or Holy Seals", async () => {
    expect((await deliver({ ...sale, amount: 3700, offers: [{ name: "Sanctuary VIP Lifetime Pass", price: 3700, type: "principal" }] })).status).toBe(200);
    // An upsell paid on its own is not a new front sale.
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "UpsellPurchase", eventId: sale.id, customData: { value: 37, currency: "USD" } }));
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({ orderId: sale.id, products: [expect.objectContaining({ name: "Sanctuary VIP Lifetime Pass", priceInCents: 3700 })], trackingParameters: expect.objectContaining({ utm_content: "test-creative" }) }));
    const request = vi.mocked(fetch).mock.calls[0]?.[1];
    const email = JSON.parse(String(request?.body)) as { subject: string; htmlContent: string; attachment: { name: string }[] };
    expect(email.subject).toContain("Sanctuary VIP Lifetime Pass");
    expect(email.htmlContent).toContain("/faith-app?paid=true");
    expect(email.attachment.map((item) => item.name)).toEqual(["Faith-Daily-Sanctuary-Devotional.pdf"]);
  });
  it("sends one Purchase with the real order total when a kit is bought with an order bump", async () => {
    const offers = [{ name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "order_bump" }, { name: "Seed of Faith — 60 Sacred Prayers", price: 2700, type: "principal" }];
    expect((await deliver({ ...sale, amount: 4400, offers })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Purchase", eventId: sale.id, customData: { value: 44, currency: "USD" } }));
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack + Seed of Faith" })],
    }));
  });
  it.each([
    [2700, "Seed of Faith"],
    [4700, "Roots of Faith"],
    [7700, "Harvest of Faith"],
    [10000, "Legacy of Faith"],
  ] as const)("delivers a $%s sale with empty offers and the real kit name", async (amount, label) => {
    expect((await deliver({ ...sale, amount, offers: [] })).status).toBe(200);
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: label })],
    }));
    expect(fetch).toHaveBeenCalledOnce();
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { subject: string; htmlContent: string };
    expect(email.subject).toContain(label);
    expect(email.htmlContent).toContain(label);
    expect(email.subject).not.toContain("Sacred Prayers");
  });
  it.each([
    [4400, "Seed of Faith"],
    [6400, "Roots of Faith"],
    [9400, "Harvest of Faith"],
    [11700, "Legacy of Faith"],
  ] as const)("delivers a $%s combo with empty offers so the bump buyer still gets email", async (amount, label) => {
    expect((await deliver({ ...sale, id: `combo-${amount}`, amount, offers: [] })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Purchase", customData: { value: amount / 100, currency: "USD" } }));
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: `${label} + Psalm 91 Divine Shield & Emergency Warfare Prayer Pack` })],
    }));
    expect(fetch).toHaveBeenCalledOnce();
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { subject: string; htmlContent: string; attachment: { name: string }[] };
    expect(email.subject).toContain(label);
    expect(email.subject).toContain("Psalm 91 Divine Shield");
    expect(email.attachment.map((item) => item.name)).toContain("Psalm-91-Divine-Shield-Prayer-Pack.pdf");
  });
  it.each([
    [3900, "Seed of Faith"],
    [5900, "Roots of Faith"],
    [8900, "Harvest of Faith"],
    [11200, "Legacy of Faith"],
  ] as const)("delivers a $%s Family Blessing combo with empty offers so the bump buyer still gets email", async (amount, label) => {
    expect((await deliver({ ...sale, id: `family-combo-${amount}`, amount, offers: [] })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Purchase", customData: { value: amount / 100, currency: "USD" } }));
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: `${label} + Family & Loved Ones Blessing & Protection Prayer Pack` })],
    }));
    expect(fetch).toHaveBeenCalledOnce();
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { subject: string; htmlContent: string; attachment: { name: string }[] };
    expect(email.subject).toContain(label);
    expect(email.subject).toContain("Family & Loved Ones Blessing");
    expect(email.htmlContent).toContain("/family-blessing-audios");
    expect(email.attachment.map((item) => item.name)).toContain("Family-Loved-Ones-Blessing-Prayer-Pack.pdf");
  });
  it.each([
    [3900, "Seed of Faith — 60 Sacred Prayers"],
    [5900, "Roots of Faith — 120 Sacred Prayers"],
    [8900, "Harvest of Faith — 180 Sacred Prayers"],
    [11200, "Legacy of Faith — 240 Sacred Prayers"],
  ] as const)("delivers a $%s Family Blessing combo when offers are populated", async (amount, kitName) => {
    const offers = [
      { name: kitName, price: amount - 1200, type: "principal" },
      { name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "order_bump" },
    ];
    expect((await deliver({ ...sale, id: `family-named-${amount}`, amount, offers })).status).toBe(200);
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: `${kitName.split(" — ")[0]} + Family & Loved Ones Blessing & Protection Prayer Pack` })],
    }));
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { htmlContent: string; attachment: { name: string }[] };
    expect(email.htmlContent).toContain("/family-blessing-audios");
    expect(email.attachment.map((item) => item.name)).toContain("Family-Loved-Ones-Blessing-Prayer-Pack.pdf");
  });
  it.each([
    [5600, "Seed of Faith"],
    [7600, "Roots of Faith"],
    [10600, "Harvest of Faith"],
    [12900, "Legacy of Faith"],
  ] as const)("delivers a $%s double-bump combo with empty offers", async (amount, label) => {
    expect((await deliver({ ...sale, id: `both-combo-${amount}`, amount, offers: [] })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Purchase", customData: { value: amount / 100, currency: "USD" } }));
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: `${label} + Psalm 91 Divine Shield & Emergency Warfare Prayer Pack + Family & Loved Ones Blessing & Protection Prayer Pack` })],
    }));
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { subject: string; htmlContent: string; attachment: { name: string }[] };
    expect(email.subject).toContain(label);
    expect(email.subject).toContain("Psalm 91 Divine Shield");
    expect(email.subject).toContain("Family & Loved Ones Blessing");
    expect(email.htmlContent).toContain("/psalm-91-audios");
    expect(email.htmlContent).toContain("/family-blessing-audios");
    expect(email.attachment.map((item) => item.name)).toContain("Psalm-91-Divine-Shield-Prayer-Pack.pdf");
    expect(email.attachment.map((item) => item.name)).toContain("Family-Loved-Ones-Blessing-Prayer-Pack.pdf");
  });
  it.each([
    [5600, "Seed of Faith — 60 Sacred Prayers"],
    [7600, "Roots of Faith — 120 Sacred Prayers"],
    [10600, "Harvest of Faith — 180 Sacred Prayers"],
    [12900, "Legacy of Faith — 240 Sacred Prayers"],
  ] as const)("delivers a $%s double-bump combo when offers are populated", async (amount, kitName) => {
    const offers = [
      { name: kitName, price: amount - 2900, type: "principal" },
      { name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "order_bump" },
      { name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "order_bump" },
    ];
    expect((await deliver({ ...sale, id: `both-named-${amount}`, amount, offers })).status).toBe(200);
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: `${kitName.split(" — ")[0]} + Psalm 91 Divine Shield & Emergency Warfare Prayer Pack + Family & Loved Ones Blessing & Protection Prayer Pack` })],
    }));
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { htmlContent: string; attachment: { name: string }[] };
    expect(email.htmlContent).toContain("/psalm-91-audios");
    expect(email.htmlContent).toContain("/family-blessing-audios");
    expect(email.attachment.map((item) => item.name)).toContain("Psalm-91-Divine-Shield-Prayer-Pack.pdf");
    expect(email.attachment.map((item) => item.name)).toContain("Family-Loved-Ones-Blessing-Prayer-Pack.pdf");
  });
  it("delivers a standalone $12 Family Blessing bump as UpsellPurchase with its audio page", async () => {
    expect((await deliver({
      ...sale, id: "family-alone", amount: 1200,
      offers: [{ name: "Family & Loved Ones Blessing & Protection Prayer Pack", price: 1200, type: "order_bump" }],
    })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "UpsellPurchase", customData: { value: 12, currency: "USD" } }));
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: "Family & Loved Ones Blessing & Protection Prayer Pack" })],
    }));
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { htmlContent: string; attachment: { name: string }[] };
    expect(email.htmlContent).toContain("/family-blessing-audios");
    expect(email.attachment.map((item) => item.name)).toEqual(["Family-Loved-Ones-Blessing-Prayer-Pack.pdf"]);
  });
  it("delivers a combo whose line items arrived as items rather than offers", async () => {
    const body = {
      ...sale, id: "combo-from-items", amount: 11700, offers: [],
      items: [
        { name: "Legacy of Faith — 240 Sacred Prayers", price: 10000, type: "principal" },
        { name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "offer_bump" },
      ],
    };
    expect((await deliver(body)).status).toBe(200);
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name: "Legacy of Faith + Psalm 91 Divine Shield & Emergency Warfare Prayer Pack" })],
    }));
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("sends the paid delivery email only once when the same order.paid webhook is posted twice", async () => {
    state.claimDelivery.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect((await deliver(sale)).status).toBe(200);
    expect((await deliver(sale)).status).toBe(200);
    expect(state.claimDelivery).toHaveBeenCalledTimes(2);
    expect(state.claimDelivery).toHaveBeenCalledWith(sale.id, expect.any(Array));
    expect(fetch).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledTimes(2);
  });
  it.each([
    ["The 40-Day Breakthrough Sanctuary", 14700, ["VIP-40-Day-Breakthrough-Sanctuary.pdf"]],
    ["365-Day Royal Covenant & Family Vault", 19700, ["VIP-365-Day-Royal-Covenant-Vault.pdf", "VIP-40-Day-Breakthrough-Sanctuary.pdf"]],
    ["The Inner Circle — 1-Year VIP Blessing", 29700, ["VIP-Inner-Circle-Legacy-Collection.pdf", "VIP-365-Day-Royal-Covenant-Vault.pdf", "VIP-40-Day-Breakthrough-Sanctuary.pdf"]],
  ] as const)("delivers the VIP collection %s with every included PDF", async (name, price, pdfs) => {
    expect((await deliver({ ...sale, id: `vip-${price}`, amount: price, offers: [{ name, price, type: "principal" }] })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "UpsellPurchase", customData: { value: price / 100, currency: "USD" } }));
    expect(state.utmify).toHaveBeenCalledWith("test-only-utmify", expect.objectContaining({
      products: [expect.objectContaining({ name })],
    }));
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { subject: string; htmlContent: string; attachment: { name: string }[] };
    expect(email.subject).toContain(name);
    expect(email.attachment.map((item) => item.name)).toEqual([...pdfs]);
    for (const pdf of pdfs) expect(email.htmlContent).toContain(`/media/ebooks/${pdf}`);
  });
  it("recognises a VIP product id when Mundpay omits the collection name", async () => {
    expect((await deliver({
      ...sale, id: "vip-by-id", amount: 19700,
      offers: [{ id: "b43389fb-92d2-4e1c-9b74-8181ff28a1db", price: 19700, type: "principal" }],
    })).status).toBe(200);
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { attachment: { name: string }[] };
    expect(email.attachment.map((item) => item.name)).toEqual([
      "VIP-365-Day-Royal-Covenant-Vault.pdf",
      "VIP-40-Day-Breakthrough-Sanctuary.pdf",
    ]);
  });
  it.each([
    ["90-Day Faith Activation Plan", 9700], ["The 7 Holy Seals", 4700], ["Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", 1700], ["Family & Loved Ones Blessing & Protection Prayer Pack", 1200],
  ])("reports %s bought alone as UpsellPurchase, never Purchase", async (name, price) => {
    expect((await deliver({ ...sale, amount: price, offers: [{ name, price, type: "up_sell" }] })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "UpsellPurchase", eventId: sale.id }));
  });
  it("forwards the buyer signals Mundpay provides to Meta and omits the ones it does not", async () => {
    await deliver({ ...sale, ip: "203.0.113.9", user_agent: "TestBrowser/1.0", customer: { ...sale.customer, country: "US" }, tracking: { ...sale.tracking, fbp: "fb.1.1700000000000.123", fbclid: "click-abc" } });
    const sent = state.meta.mock.calls[0]?.[0] as { userData: Record<string, string> };
    expect(sent.userData).toMatchObject({ email: "buyer@example.test", externalId: "buyer@example.test", clientIpAddress: "203.0.113.9", clientUserAgent: "TestBrowser/1.0", fbp: "fb.1.1700000000000.123", country: "us" });
    expect(sent.userData["fbc"]).toMatch(/^fb\.1\.\d+\.click-abc$/);
    state.meta.mockClear();
    await deliver(sale);
    expect((state.meta.mock.calls[0]?.[0] as { userData: Record<string, string> }).userData).toEqual({ email: "buyer@example.test", externalId: "buyer@example.test", name: "Buyer" });
  });
  it("fills missing browser signals from the checkout record, looked up by the keys in the order's tracking", async () => {
    const leadId = "64f1a2b3c4d5e6f708192a3b";
    state.findSignals.mockResolvedValue({ fbp: "fb.1.1700000000000.saved", fbc: "fb.1.1700000000000.savedclick", clientIpAddress: "198.51.100.7", clientUserAgent: "SavedBrowser/2.0" });
    await deliver({ ...sale, customer: { ...sale.customer, name: "Mary Ann Smith", phone: "+1 (555) 010-9999" }, tracking: { utm_source: `FBjLj6${leadId}`, utm_content: "creative|123::IwAR0clickidclickid0001::", sck: "x" } });
    const keys = state.findSignals.mock.calls[0]?.[0] as string[];
    expect(keys).toContain(leadId);
    expect(keys).toContain("fbclid:IwAR0clickidclickid0001");
    const sent = state.meta.mock.calls[0]?.[0] as { userData: Record<string, string> };
    expect(sent.userData).toMatchObject({ fbp: "fb.1.1700000000000.saved", fbc: "fb.1.1700000000000.savedclick", clientIpAddress: "198.51.100.7", clientUserAgent: "SavedBrowser/2.0", phone: "+1 (555) 010-9999", name: "Mary Ann Smith" });
  });
  it("lets the payload's own signals win over the checkout record", async () => {
    state.findSignals.mockResolvedValue({ fbp: "fb.1.1.saved", clientIpAddress: "198.51.100.7", clientUserAgent: "SavedBrowser/2.0" });
    await deliver({ ...sale, ip: "203.0.113.9", tracking: { ...sale.tracking, fbp: "fb.1.1700000000000.123" } });
    const sent = state.meta.mock.calls[0]?.[0] as { userData: Record<string, string> };
    expect(sent.userData).toMatchObject({ clientIpAddress: "203.0.113.9", fbp: "fb.1.1700000000000.123", clientUserAgent: "SavedBrowser/2.0" });
  });
  it("still sends the sale when the signal lookup fails, and logs key names without values", async () => {
    state.findSignals.mockRejectedValue(new Error("database unavailable"));
    await deliver({ ...sale, tracking: { utm_source: "FB-secret-value", fbclid: "click-secret" } });
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Purchase", eventId: sale.id }));
    const logged = vi.mocked(console.log).mock.calls.map((c) => c.join(" ")).join("\n");
    expect(logged).toContain('"trackingKeys":["fbclid","utm_source"]');
    expect(logged).toContain('"matched":false');
    expect(logged).not.toContain("secret");
  });
  it.each([
    ["a $47 downsell named 90-Day Faith Activation", [{ name: "90-Day Faith Activation", price: 4700, type: "down_sell" }]],
    ["an unnamed $47 up_sell", [{ name: null, price: 4700, type: "up_sell" }]],
    ["an unrecognised up_sell whose order total equals a kit price", [{ name: "Special Offer", price: 4600, type: "up_sell" }]],
  ])("reports %s as UpsellPurchase with the order value and id", async (_label, offers) => {
    await deliver({ ...sale, amount: 4700, offers });
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "UpsellPurchase", eventId: sale.id, customData: { value: 47, currency: "USD" } }));
  });
  it("reports the $47 Roots kit as a Purchase", async () => {
    await deliver({ ...sale, amount: 4700, offers: [{ name: "Roots of Faith", price: 4700, type: "principal" }] });
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Purchase", eventId: sale.id, customData: { value: 47, currency: "USD" } }));
  });
  it("keeps public links and the open members link while delivery gating is off", async () => {
    await deliver(sale);
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { htmlContent: string; attachment: { url: string }[] };
    expect(email.attachment[0]?.url).toBe("https://jesuscristoapp2.lovable.app/media/ebooks/The-60-Sacred-Prayers-Archangel-Michael.pdf");
    expect(email.htmlContent).toContain("/faith-app?paid=true");
    expect(email.htmlContent).not.toContain("/api/public/download");
    expect(state.recordOrder).not.toHaveBeenCalled();
  });
  it("emails signed links and a members token, and records the order, when delivery gating is on", async () => {
    vi.stubEnv("DELIVERY_GATING", "true");
    vi.stubEnv("DOWNLOAD_SIGNING_SECRET", "test-only-download-signing-secret-000001");
    await deliver(sale);
    const email = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)) as { htmlContent: string; attachment: { url: string }[] };
    expect(email.attachment.length).toBeGreaterThan(0);
    for (const a of email.attachment) expect(a.url).toMatch(/^https:\/\/jesuscristoapp2\.lovable\.app\/api\/public\/download\?f=[\w-]+\.pdf&exp=\d+&sig=[0-9a-f]{64}$/);
    expect(email.htmlContent).not.toContain("/media/ebooks/");
    expect(email.htmlContent).not.toContain("paid=true");
    expect(email.htmlContent).toMatch(/\/faith-app\?mt=\d+\.[0-9a-f]{64}/);
    expect(state.recordOrder).toHaveBeenCalledWith(sale.id, expect.arrayContaining([expect.objectContaining({ pdf: "The-60-Sacred-Prayers-Archangel-Michael.pdf" })]));
  });
  it("does not send any conversion or email for a forged notification", async () => {
    expect((await deliver(sale, "forged" )).status).toBe(401);
    expect(state.meta).not.toHaveBeenCalled();
    expect(state.utmify).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("accepts the plain Mundpay URL when no shared token is configured", async () => {
    vi.stubEnv("MUNDPAY_WEBHOOK_SECRET", "");
    expect((await deliver(sale, "")).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
  });
  it("still records a paid order whose email cannot receive delivery", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await deliver({ ...sale, customer: { email: "not-an-email" } })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.utmify).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
    const logged = errors.mock.calls.map((call) => call.join(" ")).join("\n");
    expect(logged).toContain("[mundpay] delivery email skipped; customer email failed validation");
    expect(logged).not.toContain("not-an-email");
  });
  it("processes a bumped $117 order with numeric utm_id, sku and phone", async () => {
    const body = {
      id: "01a28269-bump", status: "paid", amount: 11700, currency: "USD",
      customer: { email: "buyer@example.test", name: "Buyer", phone: 5511999999999 },
      offers: [
        { name: "Seed of Faith — 60 Sacred Prayers", price: 2700, type: "principal", sku: 1001 },
        { id: 55, name: "Psalm 91 Divine Shield & Emergency Warfare Prayer Pack", price: 1700, type: "order_bump", sku: 2002 },
      ],
      tracking: { utm_source: "FB", utm_campaign: "camp", utm_medium: "adset", utm_content: "creative", utm_term: "term", utm_id: 123456789 },
    };
    expect((await deliver(body)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Purchase", eventId: "01a28269-bump", customData: { value: 117, currency: "USD" } }));
    expect(state.adLookup).toHaveBeenCalledWith(expect.objectContaining({ utm_id: "123456789", utm_content: "creative" }));
    expect(state.utmify).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalled();
  });
  it("logs every union branch and still processes a paid order that has an id and a status", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await deliver({ id: "order-kept", status: "paid", amount: 2700, currency: "USD", customer: "not-an-object", offers: sale.offers })).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
    const logged = errors.mock.calls.map((call) => call.join(" ")).join("\n");
    expect(logged).toContain("[mundpay] invalid payload");
    expect(logged).toContain("unionErrors");
    expect(logged).toContain("customer");
    expect(logged).not.toContain("not-an-object");
  });
  it("sends nothing for a refund or chargeback (UTMify gets them from Mundpay)", async () => {
    for (const status of ["refunded", "chargeback"]) {
      expect((await deliver({ ...sale, status })).status).toBe(200);
    }
    expect(state.utmify).not.toHaveBeenCalled();
    expect(state.meta).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["refused", "incomplete", "abandoned_cart"])("recovers %s without recording a Purchase", async (status) => {
    expect((await deliver({ ...sale, status })).status).toBe(200);
    expect(state.recovery).toHaveBeenCalledWith(expect.objectContaining({ orderId: sale.id, status }));
    expect(state.meta).not.toHaveBeenCalled();
    expect(state.utmify).not.toHaveBeenCalled();
  });
  it("requires a configured secret for recovery without breaking legacy paid orders", async () => {
    vi.stubEnv("MUNDPAY_WEBHOOK_SECRET", "");
    expect((await deliver({ ...sale, status: "refused" }, "")).status).toBe(503);
    expect(state.recovery).not.toHaveBeenCalled();
    expect((await deliver(sale, "")).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
  });
  it("does not recover awaiting payment, canceled, refunded or chargeback notifications", async () => {
    for (const status of ["awaiting_payment", "canceled", "refunded", "chargeback"]) await deliver({ ...sale, status });
    expect(state.recovery).not.toHaveBeenCalled();
    expect(state.closeRecovery).toHaveBeenCalledTimes(3);
  });
  it("returns a retryable error when recovery fails", async () => {
    state.recovery.mockRejectedValue(new Error("Brevo recovery failed [503]"));
    expect((await deliver({ ...sale, status: "refused" })).status).toBe(503);
  });
  it("keeps the ad click from a pending order when the paid browser has no UTMs", async () => {
    state.loadPending.mockResolvedValue({ utm_source: "FB", utm_campaign: "camp|111", utm_content: "creative|222", fbclid: "click-9", fbp: "fb.1.1.saved" });
    expect((await deliver({ ...sale, id: "01a28269-paid", tracking: {} })).status).toBe(200);
    expect(state.loadPending).toHaveBeenCalledWith("buyer@example.test");
    expect(state.adLookup).toHaveBeenCalledWith(expect.objectContaining({ utm_campaign: "camp|111", utm_content: "creative|222", fbclid: "click-9" }));
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ userData: expect.objectContaining({ fbp: "fb.1.1.saved" }) }));
    const logged = vi.mocked(console.log).mock.calls.map((call) => call.join(" ")).join("\n");
    expect(logged).toContain("[mundpay] tracking restored from pending order");
  });
  it("lets the paid order's own tracking win over the stored click", async () => {
    state.loadPending.mockResolvedValue({ utm_source: "FB", utm_campaign: "old", utm_content: "old-ad" });
    await deliver({ ...sale, tracking: { utm_source: "ig" } });
    expect(state.adLookup).toHaveBeenCalledWith(expect.objectContaining({ utm_source: "ig", utm_campaign: "old", utm_content: "old-ad" }));
  });
  it("stores tracking from a non-paid order and does not record a purchase", async () => {
    expect((await deliver({ ...sale, id: "01a2824b-pending", status: "awaiting_payment", tracking: { utm_campaign: "camp", utm_content: "creative", utm_source: "FB", fbclid: "click" } })).status).toBe(200);
    expect(state.savePending).toHaveBeenCalledWith("buyer@example.test", "01a2824b-pending", expect.objectContaining({ utm_campaign: "camp", utm_content: "creative", fbclid: "click" }));
    expect(state.meta).not.toHaveBeenCalled();
    expect(state.utmify).not.toHaveBeenCalled();
  });
  it("still delivers paid purchases when recovery state is unavailable", async () => {
    state.closeRecovery.mockRejectedValue(new Error("Recovery state unavailable"));
    expect((await deliver(sale)).status).toBe(200);
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.utmify).toHaveBeenCalledOnce();
  });
});
