import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { assignLocation } from "@/lib/browser-nav";
import { CheckoutHandoff } from "@/components/CheckoutHandoff";
import { WhopEmbeddedCheckout } from "@/components/WhopEmbeddedCheckout";
import { OfferPage } from "@/routes/offer";

vi.mock("@/lib/browser-nav", () => ({ assignLocation: vi.fn() }));

vi.mock("@whop/checkout/react", () => ({
  WhopCheckoutEmbed: (props: {
    planId: string;
    theme: string;
    environment: string;
    returnUrl: string;
    utm?: Record<string, string>;
    onComplete?: (planId: string, receiptId?: string) => void;
  }) => (
    <div>
      <div
        data-testid="whop-embed"
        data-plan-id={props.planId}
        data-theme={props.theme}
        data-environment={props.environment}
        data-return-url={props.returnUrl}
        data-utm={props.utm ? JSON.stringify(props.utm) : ""}
      />
      <button type="button" onClick={() => props.onComplete?.(props.planId, "pay_receipt1")}>
        Finish payment
      </button>
    </div>
  ),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.sessionStorage.clear();
  window.localStorage.clear();
  delete (
    window as Window & {
      fbq?: unknown;
      __icFired?: boolean;
      __icBeaconSent?: boolean;
      __icEventId?: string;
    }
  ).fbq;
  delete (window as Window & { __icFired?: boolean }).__icFired;
  delete (window as Window & { __icBeaconSent?: boolean }).__icBeaconSent;
  delete (window as Window & { __icEventId?: string }).__icEventId;
});

function stubCheckoutWindow(path: string) {
  window.history.pushState({}, "", path);
  Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: () => true });
  (window as Window & { fbq?: (...args: unknown[]) => void }).fbq = vi.fn();
}

describe("branded embedded checkout", () => {
  it("mounts the production Whop embed for the selected kit", async () => {
    stubCheckoutWindow("/checkout/47?utm_source=meta&utm_campaign=faith&fbclid=click&seed=27");
    render(<WhopEmbeddedCheckout tier="47" />);

    expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute(
      "href",
      "/offer?utm_source=meta&utm_campaign=faith&fbclid=click",
    );
    expect(
      screen.getByRole("heading", { name: "Roots of Faith — 120 Sacred Prayers" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Family & Provision Kit")).toBeInTheDocument();
    expect(screen.getByText("COMPLETE YOUR SACRED ORDER")).toBeInTheDocument();
    expect(screen.getByText("256-bit SSL Encrypted")).toBeInTheDocument();
    expect(screen.getByText("7-Day Money-Back Guarantee")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText(/Time to Thrive/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Time to Prosperity/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/one-time add-on/i)).not.toBeInTheDocument();

    const embed = await screen.findByTestId("whop-embed");
    expect(embed).toHaveAttribute("data-plan-id", "plan_WgR9HqeLeGyCj");
    expect(embed).toHaveAttribute("data-theme", "light");
    expect(embed).toHaveAttribute("data-environment", "production");
    const returnUrl = new URL(embed.getAttribute("data-return-url") ?? "");
    expect(returnUrl.pathname).toBe("/faith-activation");
    expect(returnUrl.searchParams.get("gateway")).toBe("whop");
    expect(returnUrl.searchParams.get("plan")).toBe("47");
    expect(returnUrl.searchParams.get("utm_source")).toBe("meta");
    expect(returnUrl.searchParams.get("fbclid")).toBe("click");
    expect(returnUrl.searchParams.get("seed")).toBeNull();
    expect(embed.getAttribute("data-utm")).toBe(
      JSON.stringify({ utm_source: "meta", utm_campaign: "faith" }),
    );

    await waitFor(() => {
      expect((window as Window & { fbq?: ReturnType<typeof vi.fn> }).fbq).toHaveBeenCalledWith(
        "track",
        "InitiateCheckout",
        { value: 47, currency: "USD" },
        expect.objectContaining({ eventID: expect.stringMatching(/^ic_47_/) }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Finish payment" }));
    const assigned = vi.mocked(assignLocation).mock.calls[0]?.[0];
    const done = new URL(String(assigned));
    expect(done.pathname).toBe("/faith-activation");
    expect(done.searchParams.get("receipt_id")).toBe("pay_receipt1");
    expect(done.searchParams.get("payment_id")).toBe("pay_receipt1");
    expect(done.searchParams.get("gateway")).toBe("whop");
  });

  it("renders the embed from the price path and keeps an upsell on the hosted handoff", async () => {
    stubCheckoutWindow("/checkout/27");
    const { unmount } = render(<CheckoutHandoff tier="27" />);
    expect(await screen.findByTestId("whop-embed")).toHaveAttribute(
      "data-plan-id",
      "plan_h6kzZx4M4hlfm",
    );
    expect(screen.queryByText("Securing Your Checkout")).not.toBeInTheDocument();
    unmount();

    stubCheckoutWindow("/checkout?plan=activation&utm_source=fb");
    render(<CheckoutHandoff />);
    expect(
      await screen.findByRole("heading", { name: "Securing Your Checkout" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("whop-embed")).not.toBeInTheDocument();
    cleanup();
  });
});

describe("offer checkout routes", () => {
  it("sends each of the four kits to its embedded checkout path", () => {
    window.history.pushState({}, "", "/offer?utm_source=meta&fbclid=click");
    render(<OfferPage />);
    for (const tier of ["27", "47", "77", "100"]) {
      const link = screen.getByRole("link", {
        name: new RegExp(`Choose this Seed – \\$${tier} USD`),
      });
      expect(link).toHaveAttribute("href", `/checkout/${tier}?utm_source=meta&fbclid=click`);
    }
  });
});
