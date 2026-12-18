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
    expect(body.account_id).toBe("biz_5GhGV74BsevTjX");
    expect(body.company_id).toBeUndefined();
    expect(body.plan_id).toBe("plan_l68t61pIAioFQ");
    expect(body.variant).toBeUndefined();
    expect(save).toHaveBeenCalled();
  });

  it("charges each upsell by its Prism plan on the v1 account id", () => {
    const protection = chargeBody(
      "protection",
      saved,
      "https://jesuscristoapp2.lovable.app/faith-app?gateway=whop",
    );
    expect(protection["account_id"]).toBe("biz_5GhGV74BsevTjX");
    expect(protection["plan_id"]).toBe("plan_1RohMsPcKugxg");
    expect(protection["company_id"]).toBeUndefined();
    expect(
      chargeBody("journey", saved, "https://jesuscristoapp2.lovable.app/faith-protection")[
        "plan_id"
      ],
    ).toBe("plan_PGicyV2nWFksm");
    expect(
      chargeBody("activationDiscount", saved, "https://jesuscristoapp2.lovable.app/faith-journey")[
        "plan_id"
      ],
    ).toBe("plan_SwL8e0ihJkiOf");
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
      fallbackUrl: "https://whop.com/checkout/plan_PGicyV2nWFksm",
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
    if (!declined.ok) expect(declined.fallbackUrl).toBe("https://whop.com/checkout/plan_1RohMsPcKugxg");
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
      fallbackUrl: "https://whop.com/checkout/plan_PGicyV2nWFksm",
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
