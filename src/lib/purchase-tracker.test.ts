import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UPSELL_VALUES } from "./checkout-links";

interface Decision { name: "Purchase" | "UpsellPurchase"; eventId: string; value: number; upsell?: string }
interface Tracker {
  fire: (win: unknown, now: number) => Decision | null;
  UPSELL_VALUES: Record<string, number>;
}
// The one implementation every page loads: the same file the browser gets.
const source = readFileSync(path.resolve(process.cwd(), "public/purchase-tracker.js"), "utf8");
const holder: { exports: Partial<Tracker> } = { exports: {} };
new Function("module", source)(holder);
if (typeof holder.exports.fire !== "function") throw new Error("purchase-tracker.js did not export its API");
const tracker = holder.exports as Tracker;

const T0 = 1_800_000_000_000;
let fbq: ReturnType<typeof vi.fn>;
/** Loads a page in the same browser (shared localStorage) at a given time. */
function visit(url: string, now = T0): Decision | null {
  const u = new URL(url, "https://jesuscristoapp.com");
  return tracker.fire({ location: { pathname: u.pathname, search: u.search }, localStorage, fbq }, now);
}
const purchases = () => fbq.mock.calls.filter((c) => c[1] === "Purchase");

describe("one Purchase per front sale", () => {
  beforeEach(() => { localStorage.clear(); fbq = vi.fn(); });

  it("uses the Mundpay order id as eventID, the id the webhook sends to CAPI", () => {
    visit("/thank-you.html?paid=true&amt=27&order_id=ord-1");
    expect(fbq).toHaveBeenCalledWith("track", "Purchase", expect.objectContaining({ value: 27, currency: "USD" }), { eventID: "ord-1" });
  });
  it.each(["order_id", "orderId", "transaction_id", "sale_id", "session_id", "tx", "id"])("reads the order id from %s", (key) => {
    expect(visit(`/faith-activation?${key}=abc-9&amt=47`)?.eventId).toBe("abc-9");
  });
  it("fires on the first page reached and never again on the others", () => {
    const q = "?paid=true&amt=47&order_id=ord-2";
    for (const page of ["/faith-activation", "/thank-you", "/thank-you.html", "/obrigado.html", "/obrigado/", "/2/thank-you.html", "/order-complete", "/faith-app", "/faith-app.html", "/membros", "/faith-activation"]) visit(page + q, T0 + 1000);
    expect(purchases()).toHaveLength(1);
  });
  it("prefers the real order amount over the chosen kit", () => {
    expect(visit("/thank-you?order_id=o3&amt=27&value=44")?.value).toBe(44);
    localStorage.clear();
    expect(visit("/thank-you?order_id=o4&amt=27&total=4400")?.value).toBe(44);
    localStorage.clear();
    expect(visit("/thank-you?order_id=o5&seed=77")?.value).toBe(77);
  });
  it("falls back to the kit chosen on the offer when the URL has no amount", () => {
    localStorage.setItem("faith_selected_seed", "100");
    expect(visit("/faith-activation?order_id=o6")?.value).toBe(100);
  });
  it("without an order id fires once per browser with a stable id", () => {
    const first = visit("/faith-app?paid=true&amt=27", T0);
    expect(first).toMatchObject({ name: "Purchase", eventId: `front-27-${T0}` });
    visit("/faith-app?paid=true&amt=27", T0 + 5000);
    visit("/thank-you?paid=true&amt=27", T0 + 9000);
    visit("/order-complete?paid=true&amt=47", T0 + 86_400_000);
    expect(purchases()).toHaveLength(1);
  });
  it("does not count a failed or canceled Whop return as a purchase", () => {
    visit("/faith-activation?gateway=whop&plan=47&payment=pay_abc&status=failed&amt=47");
    visit("/faith-activation?gateway=whop&plan=47&status=canceled&paid=true&order_id=pay_abc&amt=47");
    visit("/faith-journey?plan=activation&order_id=up-1&status=failed");
    expect(fbq).not.toHaveBeenCalled();
  });
  it("reads the Whop payment id the embedded checkout appends", () => {
    expect(visit("/faith-activation?gateway=whop&plan=47&payment_id=pay_receipt1&amt=47")?.eventId).toBe("pay_receipt1");
  });
  it("does not fire a browser Purchase on a bare KashPay return", () => {
    localStorage.setItem("faith_checkout_gateway", "kashpay");
    localStorage.setItem("faith_selected_seed", "27");
    expect(visit("/faith-activation", T0 + 1000)).toBeNull();
    expect(visit("/faith-journey", T0 + 2000)).toBeNull();
    expect(visit("/faith-protection", T0 + 3000)).toBeNull();
    expect(visit("/faith-app?paid=true&delivery=1", T0 + 4000)).toBeNull();
    expect(fbq).not.toHaveBeenCalled();
  });
  it("does not fire a browser Purchase on a bare VendePay return", () => {
    localStorage.setItem("faith_checkout_gateway", "vendepay");
    localStorage.setItem("faith_selected_seed", "27");
    expect(visit("/faith-activation", T0 + 1000)).toBeNull();
    expect(visit("/faith-journey", T0 + 2000)).toBeNull();
    expect(visit("/faith-protection", T0 + 3000)).toBeNull();
    expect(visit("/faith-app?paid=true&delivery=1", T0 + 4000)).toBeNull();
    expect(fbq).not.toHaveBeenCalled();
  });
  it("still fires a Whop return Purchase when a leftover KashPay marker exists", () => {
    localStorage.setItem("faith_checkout_gateway", "kashpay");
    expect(visit("/faith-activation?gateway=whop&plan=47&payment_id=pay_receipt1&amt=47")?.eventId).toBe(
      "pay_receipt1",
    );
  });
  it("ignores pages that show no purchase", () => {
    visit("/faith-activation?utm_source=fb");
    visit("/faith-app");
    visit("/offer?paid=true&amt=27&order_id=x");
    visit("/checkout?plan=activation&order_id=x");
    expect(fbq).not.toHaveBeenCalled();
  });
  it("does not count a delivery-email or confirmation link as a purchase", () => {
    visit("/faith-app?paid=true&delivery=1");
    visit("/faith-app?mt=123.abc&delivery=1");
    expect(fbq).not.toHaveBeenCalled();
  });
  it("does not re-fire purchases recorded by the previous trackers", () => {
    localStorage.setItem("fs_purchase_fired", JSON.stringify(["old-1"]));
    visit("/faith-activation?paid=true&amt=27&order_id=old-1");
    visit("/faith-app?paid=true&amt=27");
    localStorage.clear();
    localStorage.setItem("faith_purchase_sent_27", "1");
    visit("/faith-app?paid=true&amt=27");
    expect(fbq).not.toHaveBeenCalled();
  });
  it("waits for a value instead of inventing one", () => {
    expect(visit("/thank-you?paid=true")).toBeNull();
  });
});

describe("upsell payments", () => {
  beforeEach(() => { localStorage.clear(); fbq = vi.fn(); });

  it("keeps the same prices as the checkout", () => {
    expect(tracker.UPSELL_VALUES).toEqual(UPSELL_VALUES);
  });
  it.each(Object.entries(UPSELL_VALUES))("fires UpsellPurchase for plan=%s, never Purchase", (key, value) => {
    visit(`/faith-journey?plan=${key}&order_id=up-${key}`);
    visit(`/faith-journey?plan=${key}&order_id=up-${key}`);
    expect(fbq).toHaveBeenCalledOnce();
    expect(fbq).toHaveBeenCalledWith("trackCustom", "UpsellPurchase", { value, currency: "USD", upsell: key }, { eventID: `up-${key}` });
  });
  it("treats upsell_paid=true and an upsell key in amt as upsell payments", () => {
    visit("/faith-journey?paid=true&upsell_paid=true&order_id=u1");
    visit("/faith-app?paid=true&amt=protection&order_id=u2");
    expect(purchases()).toHaveLength(0);
    expect(fbq).toHaveBeenCalledTimes(2);
  });
  it("counts a whole funnel as one Purchase plus one UpsellPurchase per upsell", () => {
    visit("/faith-activation?order_id=front-A&amt=47", T0);
    visit("/faith-journey?order_id=up-B", T0 + 60_000);
    visit("/faith-protection?order_id=up-C", T0 + 120_000);
    visit("/faith-app?order_id=up-D&paid=true", T0 + 180_000);
    visit("/faith-app?paid=true&amt=47", T0 + 200_000);
    expect(purchases()).toHaveLength(1);
    const upsells = fbq.mock.calls.filter((c) => c[1] === "UpsellPurchase").map((c) => [(c[2] as { upsell: string }).upsell, (c[3] as { eventID: string }).eventID]);
    expect(upsells).toEqual([["activation", "up-B"], ["journey", "up-C"], ["protection", "up-D"]]);
  });
  it("names the $47 downsell when the activation return carries that amount", () => {
    expect(visit("/faith-journey?order_id=d1&value=47")).toMatchObject({ name: "UpsellPurchase", upsell: "activationDiscount", value: 47 });
  });
});
