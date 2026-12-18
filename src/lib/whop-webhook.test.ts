import { describe, expect, it } from "vitest";
import {
  isFulfillableWhopEvent,
  isGrowthCompassPayment,
  parseWhopPayment,
  productsForWhopPayload,
  tierForWhopPayment,
  upsellForWhopPayment,
  verifyWhopSignature,
} from "./whop-webhook";

const SECRET = "ws_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const OFFICIAL_BODY =
  '{"id":"msg_bQPHmO2eBnHYtWWuxAN9K3Xd","type":"payment.succeeded","api_version":"v1"}';

describe("Whop webhook parsing", () => {
  it("accepts Whop's published signature for a ws_ secret", async () => {
    const ok = await verifyWhopSignature(
      OFFICIAL_BODY,
      {
        id: "msg_bQPHmO2eBnHYtWWuxAN9K3Xd",
        timestamp: "1786381404",
        signature: "v1,046B11XXOpx7zrQSTM+XYW8FwYZ+NqHCuvMDAF5Wr/A=",
      },
      SECRET,
      1786381404 * 1000,
    );
    expect(ok).toBe(true);
  });

  it("rejects a stale or altered signature", async () => {
    const now = Date.now();
    const timestamp = String(Math.floor(now / 1000));
    expect(
      await verifyWhopSignature(
        "{}",
        {
          id: "msg_1",
          timestamp,
          signature: "v1,aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa=",
        },
        SECRET,
        now,
      ),
    ).toBe(false);
    expect(
      await verifyWhopSignature(
        OFFICIAL_BODY,
        {
          id: "msg_bQPHmO2eBnHYtWWuxAN9K3Xd",
          timestamp: "1786381404",
          signature: "v1,046B11XXOpx7zrQSTM+XYW8FwYZ+NqHCuvMDAF5Wr/A=",
        },
        SECRET,
        Date.now(),
      ),
    ).toBe(false);
  });

  it("maps each new product id onto the existing delivery tier", () => {
    expect(tierForWhopPayment({ product_id: "prod_96k49Zwtiijm6" })).toBe(60);
    expect(tierForWhopPayment({ product: { id: "prod_YGJXYUObnUkHd" } })).toBe(120);
    expect(tierForWhopPayment({ line_items: [{ product_id: "prod_JG1sdMkJErmBq" }] })).toBe(180);
    expect(tierForWhopPayment({ product_id: "prod_TNOyNh3oVwhjj" })).toBe(240);
    expect(upsellForWhopPayment({ product_id: "prod_DsBYcsCPaLcP0" })).toBe("activation");
    expect(upsellForWhopPayment({ product_id: "prod_BH1hKnX4SHBjo", total: 47 })).toBe(
      "activationDiscount",
    );
    expect(upsellForWhopPayment({ product_id: "prod_pHnyRT3H66r7L" })).toBe("journey");
    expect(
      upsellForWhopPayment({
        product_id: "prod_l05UDirq6MerD",
        total: { amount: "47.00", currency: "usd" },
      }),
    ).toBe("protection");
    expect(productsForWhopPayload({ product_id: "prod_n7H9vuIMOcgZd" })).toEqual([
      { kind: "bump", key: "psalm91" },
    ]);
  });

  it("does not guess a $47 payment that has no recognised product", () => {
    expect(tierForWhopPayment({ subtotal: 47 })).toBeUndefined();
    expect(upsellForWhopPayment({ subtotal: 47 })).toBeUndefined();
    expect(productsForWhopPayload({ product_id: "prod_notours000000" })).toEqual([]);
    expect(tierForWhopPayment({ variant_id: "variant_example", subtotal: 27 })).toBeUndefined();
  });

  it("keeps a kit and its order bump in one payment", () => {
    const products = productsForWhopPayload({
      line_items: [{ product_id: "prod_96k49Zwtiijm6" }, { product_id: "prod_n7H9vuIMOcgZd" }],
    });
    expect(products).toEqual([
      { kind: "tier", count: 60 },
      { kind: "bump", key: "psalm91" },
    ]);
  });

  it("reads the buyer, the saved card and the charged dollars", () => {
    const { event, payment } = parseWhopPayment({
      type: "payment.succeeded",
      account_id: "biz_9GOcgfajMtmfdi",
      data: {
        id: "pay_front27",
        status: "succeeded",
        product_id: "prod_96k49Zwtiijm6",
        member_id: "mber_buyer",
        payment_method_id: "payt_card",
        membership_id: "mem_order",
        customer_email: "Buyer@Example.test",
        total: { amount: "27.00", currency: "usd" },
        user: { name: "Ann Buyer" },
      },
    });
    expect(event).toBe("payment.succeeded");
    expect(isFulfillableWhopEvent(event, payment.status)).toBe(true);
    expect(isGrowthCompassPayment(payment.companyIds)).toBe(true);
    expect(payment).toMatchObject({
      id: "pay_front27",
      email: "buyer@example.test",
      name: "Ann Buyer",
      amount: 27,
      tier: 60,
      memberId: "mber_buyer",
      paymentMethodId: "payt_card",
      membershipId: "mem_order",
    });
  });

  it("ignores a failed payment and a different company", () => {
    expect(isFulfillableWhopEvent("payment.succeeded", "failed")).toBe(false);
    expect(isFulfillableWhopEvent("payment.failed", "succeeded")).toBe(false);
    expect(isGrowthCompassPayment(["biz_someoneelse"])).toBe(false);
    expect(isGrowthCompassPayment([])).toBe(true);
  });
});
