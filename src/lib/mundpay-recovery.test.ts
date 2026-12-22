import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { checkoutLink } from "./checkout-links";
import { parseMundpaySale } from "./mundpay";
import { recoveryCheckout, recoveryReason } from "./mundpay-recovery";
import { sendMundpayRecovery, closeMundpayRecovery } from "./mundpay-recovery.server";
import { brevoIdempotencyKey, isBrevoIdempotencyKey } from "./brevo.server";

const db = vi.hoisted(() => ({
  row: { paid: false, sent_at: null as string | null, claim_id: null as string | null },
  fail: false,
  claimed: false,
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    rpc: async (_name: string, args: { p_claim_id: string }) => {
      if (db.fail) return { data: null, error: { code: "TEST_FAILURE" } };
      if (db.row.paid || db.row.sent_at || db.claimed) return { data: false, error: null };
      db.claimed = true;
      db.row.claim_id = args.p_claim_id;
      return { data: true, error: null };
    },
    from: () => ({
      upsert: async (values: { paid: boolean }) => { db.row.paid = values.paid; return { error: null }; },
      select: () => ({ eq: () => ({ single: async () => ({ data: db.row, error: null }) }) }),
      update: (values: { sent_at: string }) => ({ eq: () => ({ eq: async () => {
        db.row.sent_at = values.sent_at;
        return { error: null };
      } }) }),
    }),
  },
}));

function sale(price = 4700, name = "120 Sacred Prayers", type = "principal") {
  return parseMundpaySale({ id: "test-recovery-order", status: "refused", amount: price, currency: "USD",
    customer: { email: "buyer@example.test", name: "Buyer" }, offers: [{ price, name, type }],
    tracking: { utm_source: "FB", utm_campaign: "Campaign|111", utm_content: "Ad|222", fbclid: "click-123", xcod: "x-1", client_reference_id: "ref-1" },
  });
}

describe("Mundpay recovery eligibility and checkout attribution", () => {
  it.each(["refused", "order.refused"])("accepts the official %s notification", (status) => {
    expect(recoveryReason(status)).toBe("refused");
  });
  it.each(["incomplete", "abandoned_cart"])("recovers official abandoned status %s", (status) => {
    expect(recoveryReason(status)).toBe("abandoned");
  });
  it.each(["paid", "refunded", "chargeback", "canceled", "awaiting_payment", "pending", "declined", "initiate_checkout"])("does not recover %s", (status) => {
    expect(recoveryReason(status)).toBeNull();
  });
  it.each([
    [2700, "60 Sacred Prayers", "27"],
    [4700, "120 Sacred Prayers", "47"],
    [7700, "180 Sacred Prayers", "77"],
    [10000, "240 Sacred Prayers", "100"],
    [9700, "Faith Activation", "activation"],
    [4700, "Faith Activation Special Access", "activationDiscount"],
    [3700, "Sanctuary VIP Lifetime Pass", "journey"],
    [4700, "7 Holy Seals", "protection"],
  ])("recovers %s cents for %s to its own Whop checkout", (price, name, key) => {
    const checkout = recoveryCheckout(sale(Number(price), String(name)));
    expect(checkout).not.toBeNull();
    if (!checkout) throw new Error("Missing checkout");
    const url = new URL(checkout);
    const expected = new URL(checkoutLink(String(key)));
    expect(url.hostname).toBe("whop.com");
    expect(url.origin + url.pathname).toBe(expected.origin + expected.pathname);
    expect(url.searchParams.get("utm_content")).toBe("Ad|222");
    expect(url.searchParams.get("utm_campaign")).toBe("Campaign|111");
    expect(url.searchParams.get("fbclid")).toBe("click-123");
    expect(url.searchParams.get("xcod")).toBe("x-1");
    expect(url.searchParams.get("client_reference_id")).toBe("ref-1");
  });
  it("uses the $27 main product rather than the $74 total with a $47 bump", () => {
    const order = sale(2700, "60 Sacred Prayers");
    order.amount = 74;
    order.offers.push({ price: 4700, name: "7 Holy Seals", type: "offer_bump" });
    expect(recoveryCheckout(order)).toContain("plan_DEt9VeGJo2lnE");
    expect(recoveryCheckout(order)).not.toContain("plan_1RohMsPcKugxg");
  });
  it("skips unknown products and non-USD purchases", () => {
    expect(recoveryCheckout(sale(8800, "Unknown product"))).toBeNull();
    expect(recoveryCheckout({ ...sale(), currency: "BRL" })).toBeNull();
  });
  it("does not recover Holy Seals to the checkout now selling Sanctuary", () => {
    expect(recoveryCheckout(sale(4700, "7 Holy Seals"))).toContain("plan_1RohMsPcKugxg");
    expect(recoveryCheckout(sale(4700, "7 Holy Seals"))).not.toContain("plan_PGicyV2nWFksm");
  });
});

describe("Durable recovery sending", () => {
  beforeEach(() => {
    db.row = { paid: false, sent_at: null, claim_id: null };
    db.fail = false; db.claimed = false;
    vi.stubEnv("BREVO_API_KEY", "test-brevo");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 201 })));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });
  it("sends a refused order once and records successful dispatch", async () => {
    await sendMundpayRecovery(sale());
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith("https://api.brevo.com/v3/smtp/email", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ "api-key": "test-brevo", accept: "application/json" }),
    }));
    const request = vi.mocked(fetch).mock.calls[0]?.[1];
    const email = JSON.parse(String(request?.body)) as {
      sender: { email: string };
      headers?: { idempotencyKey?: string };
    };
    expect(email.sender.email).toBe("support.fakko.solutions@gmail.com");
    expect(isBrevoIdempotencyKey(email.headers?.idempotencyKey)).toBe(true);
    expect(email.headers?.idempotencyKey).toBe(
      await brevoIdempotencyKey("mundpay-recovery", sale().orderId),
    );
    expect(email.headers?.idempotencyKey).not.toBe(`mundpay-recovery-${sale().orderId}`);
    expect(db.row.sent_at).not.toBeNull();
    await sendMundpayRecovery(sale());
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("sends once for concurrent duplicate notifications", async () => {
    const results = await Promise.allSettled([sendMundpayRecovery(sale()), sendMundpayRecovery(sale())]);
    expect(fetch).toHaveBeenCalledOnce();
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
  });
  it("does not remind a confirmed order when a delayed refusal arrives", async () => {
    await closeMundpayRecovery(sale().orderId);
    await sendMundpayRecovery(sale());
    expect(fetch).not.toHaveBeenCalled();
  });
  it("keeps a failed Brevo dispatch unsent and surfaces the status", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response("Unavailable", { status: 503 }));
    await expect(sendMundpayRecovery(sale())).rejects.toThrow("Brevo recovery failed [503]");
    expect(db.row.sent_at).toBeNull();
  });
  it("records dispatch when Brevo reports the recovery idempotency key was already used", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({
      code: "duplicate_parameter", message: "Email for the idempotency key has already been processed",
    }), { status: 400, headers: { "Content-Type": "application/json" } }));
    await sendMundpayRecovery(sale());
    expect(db.row.sent_at).not.toBeNull();
  });
  it("fails closed if the duplicate-suppression database is unavailable", async () => {
    db.fail = true;
    await expect(sendMundpayRecovery(sale())).rejects.toThrow("Recovery claim failed");
    expect(fetch).not.toHaveBeenCalled();
  });
});