import { describe, expect, it } from "vitest";
import { checkoutLink, checkoutLinkForGateway, UPSELL_VALUES } from "./checkout-links";

describe("live Whop checkout mapping", () => {
  it("routes the $27 tier to its Whop checkout", () => {
    expect(checkoutLink("27")).toBe("https://whop.com/checkout/plan_DEt9VeGJo2lnE");
  });
  it("routes the $47 tier to its Whop checkout", () => {
    expect(checkoutLink("47")).toBe("https://whop.com/checkout/plan_QSznw7Pz2QRAa");
  });
  it("routes the $77 tier to its Whop checkout", () => {
    expect(checkoutLink("77")).toBe("https://whop.com/checkout/plan_MjjpxpUVJ6h2b");
  });
  it("routes the $100 tier to its Whop checkout", () => {
    expect(checkoutLink("100")).toBe("https://whop.com/checkout/plan_FUMCE8scKDHCb");
  });
  it("routes the $97 upsell to the activation checkout", () => {
    expect(checkoutLink("activation")).toBe("https://whop.com/checkout/plan_l68t61pIAioFQ");
  });
  it("routes the $47 wheel downsell to its distinct checkout", () => {
    expect(checkoutLink("activationDiscount")).toBe("https://whop.com/checkout/plan_SwL8e0ihJkiOf");
    expect(checkoutLink("activationDiscount")).not.toBe(checkoutLink("47"));
  });
  it("routes the $37 Sanctuary pass to its Whop checkout", () => {
    expect(checkoutLink("journey")).toBe("https://whop.com/checkout/plan_PGicyV2nWFksm");
    expect(UPSELL_VALUES["journey"]).toBe(37);
  });
  it("routes the $47 Holy Seals to its own checkout, not Sanctuary", () => {
    expect(checkoutLink("protection")).toBe("https://whop.com/checkout/plan_1RohMsPcKugxg");
    expect(UPSELL_VALUES["protection"]).toBe(47);
    expect(checkoutLink("protection")).not.toBe(checkoutLink("journey"));
    expect(checkoutLink("protection")).not.toBe(checkoutLink("activationDiscount"));
  });
  it("has no Whop checkout for the retired Psalm 91 bump", () => {
    expect(checkoutLink("psalm91")).toBe("/support");
  });
  it("keeps the VIP collections on their Mundpay checkouts until Whop plans exist", () => {
    expect(checkoutLink("vip147")).toBe("https://checkout.mundpay.com/01a28f75-f2ff-7051-8b9c-b25310f60060");
    expect(checkoutLink("vip197")).toBe("https://checkout.mundpay.com/01a28f76-ee92-723c-8e47-d06bc6b38cb1");
    expect(checkoutLink("vip297")).toBe("https://checkout.mundpay.com/01a28f77-5855-70d5-960c-c198f36a0d08");
    expect(UPSELL_VALUES["vip147"]).toBe(147);
    expect(UPSELL_VALUES["vip197"]).toBe(197);
    expect(UPSELL_VALUES["vip297"]).toBe(297);
  });
});

describe("Mundpay checkout mapping", () => {
  it("keeps the $27 Mundpay checkout for an explicit mundpay lookup", () => {
    expect(checkoutLinkForGateway("mundpay", "27")).toBe(
      "https://checkout.mundpay.com/01a20f28-5c62-7096-b0dc-ad271dfb3b93",
    );
  });
  it("keeps the $47 Mundpay checkout for an explicit mundpay lookup", () => {
    expect(checkoutLinkForGateway("mundpay", "47")).toBe(
      "https://checkout.mundpay.com/01a213d2-be00-736c-aab1-b861e17e4ea9",
    );
  });
  it("keeps the $77 Mundpay checkout for an explicit mundpay lookup", () => {
    expect(checkoutLinkForGateway("mundpay", "77")).toBe(
      "https://checkout.mundpay.com/01a213da-ea60-7399-a43b-6999815c8937",
    );
  });
  it("keeps the $100 Mundpay checkout for an explicit mundpay lookup", () => {
    expect(checkoutLinkForGateway("mundpay", "100")).toBe(
      "https://checkout.mundpay.com/01a213df-e59f-71ec-b914-859eeb17cb34",
    );
  });
  it("keeps the $97 activation Mundpay checkout", () => {
    expect(checkoutLinkForGateway("mundpay", "activation")).toBe(
      "https://checkout.mundpay.com/01a213ef-53cf-717b-9f77-c552791d6456",
    );
  });
  it("keeps the $47 wheel Mundpay checkout distinct from the $47 tier", () => {
    expect(checkoutLinkForGateway("mundpay", "activationDiscount")).toBe(
      "https://checkout.mundpay.com/01a213fa-643b-73f7-a5f4-63c80913b32f",
    );
    expect(checkoutLinkForGateway("mundpay", "activationDiscount")).not.toBe(
      checkoutLinkForGateway("mundpay", "47"),
    );
  });
  it("keeps the $37 Sanctuary Mundpay checkout", () => {
    expect(checkoutLinkForGateway("mundpay", "journey")).toBe(
      "https://checkout.mundpay.com/01a21917-8712-73dc-af0f-ed41e90f0dda?ref=",
    );
  });
  it("keeps the $47 Holy Seals Mundpay checkout off the Sanctuary link", () => {
    expect(checkoutLinkForGateway("mundpay", "protection")).toBe(
      "https://checkout.mundpay.com/01a26a66-df6d-729c-8292-c65950962e9d?ref=",
    );
    expect(checkoutLinkForGateway("mundpay", "protection")).not.toBe(
      checkoutLinkForGateway("mundpay", "journey"),
    );
  });
  it("keeps each VIP Mundpay checkout for an explicit mundpay lookup", () => {
    expect(checkoutLinkForGateway("mundpay", "vip147")).toBe(
      "https://checkout.mundpay.com/01a28f75-f2ff-7051-8b9c-b25310f60060",
    );
    expect(checkoutLinkForGateway("mundpay", "vip197")).toBe(
      "https://checkout.mundpay.com/01a28f76-ee92-723c-8e47-d06bc6b38cb1",
    );
    expect(checkoutLinkForGateway("mundpay", "vip297")).toBe(
      "https://checkout.mundpay.com/01a28f77-5855-70d5-960c-c198f36a0d08",
    );
  });
});
