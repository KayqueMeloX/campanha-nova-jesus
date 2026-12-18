import { afterEach, describe, expect, it, vi } from "vitest";
import { chargeBody, chargeWhopUpsell } from "./whop-upsell.server";
import type { SavedWhopPayment } from "./whop-payment-store.server";

const saved: SavedWhopPayment = {
  memberId: "mber_buyer",
  paymentMethodId: "payt_card",
  paymentId: "pay_front",
  email: "buyer@example.test",
};

describe("Whop 1-click upsell", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("charges the saved card for the requested product and continues the funnel", async () => {
    const fetchImpl = vi.fn(
      async (_url: RequestInfo | URL, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            id: "pay_upsell",
            status: "paid",
            member_id: "mber_buyer",
            payment_method_id: "payt_card",
          }),
          { status: 201 },
        ),
    );
    const save = vi.fn(async () => undefined);
    const result = await chargeWhopUpsell(
      {
        step: "activation",
        paymentId: "pay_front",
        search: "?utm_campaign=faith",
      },
      {
        apiKey: "test-whop-key",
        fetchImpl: fetchImpl as unknown as typeof fetch,
        find: async () => null,
        save,
        sleep: async () => undefined,
      },
    );
    expect(result).toEqual({
      ok: true,
      nextUrl:
        "/faith-journey?gateway=whop&utm_campaign=faith&member_id=mber_buyer&payment_id=pay_upsell",
    });
    expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://api.whop.com/api/v1/payments/pay_front");
    const charge = fetchImpl.mock.calls[1] as [string, RequestInit];
    expect(charge?.[0]).toBe("https://api.whop.com/api/v1/payments");
    const body = JSON.parse(String(charge?.[1]?.body));
    expect(body.account_id).toBe("biz_9GOcgfajMtmfdi");
    expect(body.variant).toEqual({
      product_id: "prod_DsBYcsCPaLcP0",
      currency: "usd",
      billing_type: "one_time",
      initial_price: 97,
    });
    expect(JSON.stringify(body)).not.toContain("plan_");
    expect(save).toHaveBeenCalled();
  });

  it("builds a charge from the product id, not a plan id", () => {
    expect(
      chargeBody("protection", saved, "https://jesuscristoapp2.lovable.app/faith-app?gateway=whop")
        ["variant"],
    ).toEqual({
      product_id: "prod_l05UDirq6MerD",
      currency: "usd",
      billing_type: "one_time",
      initial_price: 47,
    });
    expect(
      chargeBody("journey", saved, "https://jesuscristoapp2.lovable.app/faith-protection")["variant"],
    ).toMatchObject({
      product_id: "prod_pHnyRT3H66r7L",
      initial_price: 37,
    });
    expect(
      chargeBody("activationDiscount", saved, "https://jesuscristoapp2.lovable.app/faith-journey")
        ["variant"],
    ).toMatchObject({
      product_id: "prod_BH1hKnX4SHBjo",
      initial_price: 47,
    });
  });

  it("falls back to the Whop checkout when the saved card cannot be charged", async () => {
    const missing = await chargeWhopUpsell(
      { step: "journey", email: "buyer@example.test" },
      {
        apiKey: "test-whop-key",
        find: async () => saved,
        save: async () => undefined,
      },
    );
    expect(missing).toEqual({
      ok: false,
      fallbackUrl: "https://whop.com/growth-compass-1e53/sanctuary-vip-lifetime-pass/",
    });

    const declined = await chargeWhopUpsell(
      { step: "protection", memberId: "mber_buyer" },
      {
        apiKey: "test-whop-key",
        fetchImpl: vi.fn(
          async () => new Response("no", { status: 402 }),
        ) as unknown as typeof fetch,
        find: async () => saved,
        save: async () => undefined,
      },
    );
    expect(declined.ok).toBe(false);
    if (!declined.ok) expect(declined.fallbackUrl).toContain("the-7-holy-seals");
  });

  it("does not send the buyer to a second checkout while Whop is still charging", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            id: "pay_open",
            status: "open",
            member_id: "mber_buyer",
            payment_method_id: "payt_card",
          }),
          { status: 201 },
        ),
    );
    const result = await chargeWhopUpsell(
      { step: "journey", memberId: "mber_buyer" },
      {
        apiKey: "test-whop-key",
        fetchImpl: fetchImpl as unknown as typeof fetch,
        find: async () => saved,
        save: async () => undefined,
        sleep: async () => undefined,
      },
    );
    expect(result).toEqual({
      ok: false,
      pending: true,
      fallbackUrl: "https://whop.com/growth-compass-1e53/sanctuary-vip-lifetime-pass/",
    });
  });

  it("uses a stored member when the redirect has no payment id", async () => {
    const fetchImpl = vi.fn(
      async (_url: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify({ id: "pay_journey", status: "succeeded" }), { status: 201 }),
    );
    const result = await chargeWhopUpsell(
      { step: "journey", memberId: "mber_buyer" },
      {
        apiKey: "test-whop-key",
        fetchImpl: fetchImpl as unknown as typeof fetch,
        find: async () => saved,
        save: async () => undefined,
        sleep: async () => undefined,
      },
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.nextUrl).toContain("/faith-protection?");
    expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://api.whop.com/api/v1/payments");
  });
});
