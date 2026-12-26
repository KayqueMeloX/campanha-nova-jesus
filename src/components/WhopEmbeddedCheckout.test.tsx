import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { assignLocation, replaceLocation } from "@/lib/browser-nav";
import { CHECKOUT_ORIGIN_KEY } from "@/lib/checkout-back";
import { CheckoutHandoff } from "@/components/CheckoutHandoff";
import { WhopEmbeddedCheckout } from "@/components/WhopEmbeddedCheckout";
import { OfferPage } from "@/routes/offer";

vi.mock("@/lib/browser-nav", () => ({ assignLocation: vi.fn(), replaceLocation: vi.fn() }));

vi.mock("@whop/elements", () => ({
  loadWhop: () =>
    Promise.resolve(function Whop() {
      return {};
    }),
}));

vi.mock("@whop/elements-react", () => ({
  WhopElements: ({ children, environment }: { children: ReactNode; environment?: string }) => (
    <div data-testid="whop-elements" data-environment={environment ?? ""}>
      {children}
    </div>
  ),
  Checkout: (props: {
    plan: string;
    returnUrl: string;
    metadata?: Record<string, string>;
    attribution?: Record<string, string>;
    appearance?: { theme?: { appearance?: string } };
    onComplete?: (completion: { result: string; paymentId?: string; sessionId: string }) => void;
    children?: ReactNode;
  }) => (
    <div>
      <div
        data-testid="whop-embed"
        data-plan-id={props.plan}
        data-theme={props.appearance?.theme?.appearance ?? ""}
        data-return-url={props.returnUrl}
        data-attribution={props.attribution ? JSON.stringify(props.attribution) : ""}
        data-metadata={props.metadata ? JSON.stringify(props.metadata) : ""}
      />
      <button
        type="button"
        onClick={() =>
          props.onComplete?.({ result: "payment", paymentId: "pay_receipt1", sessionId: "chs_1" })
        }
      >
        Finish payment
      </button>
      <button
        type="button"
        onClick={() => props.onComplete?.({ result: "setup", sessionId: "chs_1" })}
      >
        Save method
      </button>
      {props.children}
    </div>
  ),
  CheckoutElement: () => <div data-testid="whop-checkout-element" />,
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
    expect(screen.queryByText(/Time to Blessing/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Time to Prosperity/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/one-time add-on/i)).not.toBeInTheDocument();

    const embed = await screen.findByTestId("whop-embed");
    expect(embed).toHaveAttribute("data-plan-id", "plan_QSznw7Pz2QRAa");
    expect(embed).toHaveAttribute("data-theme", "light");
    expect(screen.getByTestId("whop-elements")).toHaveAttribute("data-environment", "production");
    expect(embed).toHaveAttribute("data-metadata", JSON.stringify({ kit: "47" }));
    const returnUrl = new URL(embed.getAttribute("data-return-url") ?? "");
    expect(returnUrl.pathname).toBe("/faith-activation");
    expect(returnUrl.searchParams.get("gateway")).toBe("whop");
    expect(returnUrl.searchParams.get("plan")).toBe("47");
    expect(returnUrl.searchParams.get("utm_source")).toBe("meta");
    expect(returnUrl.searchParams.get("fbclid")).toBe("click");
    expect(returnUrl.searchParams.get("seed")).toBeNull();
    expect(embed.getAttribute("data-attribution")).toBe(
      JSON.stringify({ utmSource: "meta", utmCampaign: "faith" }),
    );

    await waitFor(() => {
      expect((window as Window & { fbq?: ReturnType<typeof vi.fn> }).fbq).toHaveBeenCalledWith(
        "track",
        "InitiateCheckout",
        { value: 47, currency: "USD" },
        expect.objectContaining({ eventID: expect.stringMatching(/^ic_47_/) }),
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Save method" }));
    expect(vi.mocked(assignLocation)).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(vi.mocked(replaceLocation)).toHaveBeenCalledWith(
      "/offer?utm_source=meta&utm_campaign=faith&fbclid=click",
    );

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
      "plan_DEt9VeGJo2lnE",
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

  it("keeps a White Page front-kit visit on the Whop embed", async () => {
    stubCheckoutWindow("/checkout/47?utm_source=meta");
    render(<CheckoutHandoff tier="47" search="?utm_source=meta" />);
    expect(await screen.findByTestId("whop-embed")).toHaveAttribute(
      "data-plan-id",
      "plan_QSznw7Pz2QRAa",
    );
    expect(screen.queryByText("Securing Your Checkout")).not.toBeInTheDocument();
  });

  it("sends an /offer front-kit visit to the VendePay hosted checkout", async () => {
    stubCheckoutWindow("/checkout/77?gateway=vendepay&utm_source=meta&fbclid=click");
    const { unmount } = render(
      <CheckoutHandoff tier="77" search="?gateway=vendepay&utm_source=meta&fbclid=click" />,
    );
    expect(
      await screen.findByRole("heading", { name: "Securing Your Checkout" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("whop-embed")).not.toBeInTheDocument();
    expect(screen.getByText("Payments are processed securely by VendePay.")).toBeInTheDocument();
    const proceed = screen.getByRole("link", { name: /Proceed to Checkout/ });
    await waitFor(() => {
      const href = proceed.getAttribute("href") ?? "";
      expect(
        href.startsWith("https://checkout.vendepay.com.br/c/698baf6d-f5d4-4a73-aad6-79af288e90de"),
      ).toBe(true);
      const url = new URL(href);
      expect(url.searchParams.get("utm_source")).toBe("meta");
      expect(url.searchParams.get("fbclid")).toBe("click");
      expect(url.searchParams.get("gateway")).toBeNull();
    });
    expect((window as Window & { fbq?: ReturnType<typeof vi.fn> }).fbq).toHaveBeenCalledTimes(1);
    expect((window as Window & { fbq?: ReturnType<typeof vi.fn> }).fbq).toHaveBeenCalledWith(
      "track",
      "InitiateCheckout",
      { value: 77, currency: "USD" },
      expect.objectContaining({ eventID: expect.stringMatching(/^ic_77_/) }),
    );
    unmount();
  });

  it.each([
    ["27", "https://checkout.vendepay.com.br/c/b4fc3370-b0ae-4c84-805d-bbdf9af02f8b"],
    ["47", "https://checkout.vendepay.com.br/c/cb636cae-96ed-4826-9e45-f2258428f441"],
    ["77", "https://checkout.vendepay.com.br/c/698baf6d-f5d4-4a73-aad6-79af288e90de"],
    ["100", "https://checkout.vendepay.com.br/c/c824cf36-733d-4141-9095-63610d1f81b9"],
  ])("redirects /checkout/%s?gateway=vendepay to its VendePay checkout", async (tier, checkout) => {
    stubCheckoutWindow(`/checkout/${tier}?gateway=vendepay&utm_source=meta`);
    const { unmount } = render(
      <CheckoutHandoff tier={tier} search="?gateway=vendepay&utm_source=meta" />,
    );
    const proceed = await screen.findByRole("link", { name: /Proceed to Checkout/ });
    await waitFor(() => {
      const href = proceed.getAttribute("href") ?? "";
      expect(href.startsWith(checkout)).toBe(true);
      expect(new URL(href).searchParams.get("utm_source")).toBe("meta");
    });
    unmount();
  });

  it("keeps an in-flight KashPay checkout visit on its KashPay URL", async () => {
    stubCheckoutWindow("/checkout/47?gateway=kashpay&utm_source=meta");
    render(<CheckoutHandoff tier="47" search="?gateway=kashpay&utm_source=meta" />);
    expect(screen.getByText("Payments are processed securely by KashPay.")).toBeInTheDocument();
    const proceed = screen.getByRole("link", { name: /Proceed to Checkout/ });
    await waitFor(() => {
      expect(proceed.getAttribute("href") ?? "").toMatch(
        /^https:\/\/checkout\.kashpay\.com\.br\/checkout\/checkout-1798058586059/,
      );
    });
  });

  it.each([
    ["seed", "27", "plan_DEt9VeGJo2lnE"],
    ["roots", "47", "plan_QSznw7Pz2QRAa"],
    ["harvest", "77", "plan_MjjpxpUVJ6h2b"],
    ["legacy", "100", "plan_FUMCE8scKDHCb"],
    ["27", "27", "plan_DEt9VeGJo2lnE"],
    ["47", "47", "plan_QSznw7Pz2QRAa"],
    ["77", "77", "plan_MjjpxpUVJ6h2b"],
    ["100", "100", "plan_FUMCE8scKDHCb"],
  ])("opens the embedded checkout for ?plan=%s", async (plan, tier, planId) => {
    stubCheckoutWindow(`/checkout?plan=${plan}&utm_source=meta`);
    render(<CheckoutHandoff />);
    const embed = await screen.findByTestId("whop-embed");
    expect(embed).toHaveAttribute("data-plan-id", planId);
    expect(embed).toHaveAttribute("data-metadata", JSON.stringify({ kit: tier }));
    const returnUrl = new URL(embed.getAttribute("data-return-url") ?? "");
    expect(returnUrl.searchParams.get("plan")).toBe(tier);
    expect(screen.queryByText("Securing Your Checkout")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /support/i })).not.toBeInTheDocument();
    cleanup();
  });

  it("tells a declined buyer to try again without treating the visit as paid", async () => {
    stubCheckoutWindow("/checkout/77?retry=canceled&utm_source=meta");
    render(<WhopEmbeddedCheckout tier="77" />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your payment was not completed, so you were not charged. Please try again.",
    );
    expect(
      screen.getByRole("heading", { name: "Harvest of Faith — 180 Sacred Prayers" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/\$17/)).not.toBeInTheDocument();
  });
});

function revealOfferPitch(container: HTMLElement) {
  const video = container.querySelector("video");
  if (!video) throw new Error("The offer video must exist");
  Object.defineProperty(video, "currentTime", { configurable: true, value: 90 });
  fireEvent.timeUpdate(video);
}

describe("offer checkout routes", () => {
  it("sends each of the four kits to its VendePay checkout handoff", () => {
    window.history.pushState({}, "", "/offer?utm_source=meta&fbclid=click");
    const { container } = render(<OfferPage />);
    revealOfferPitch(container);
    for (const tier of ["27", "47", "77", "100"]) {
      const link = screen.getByRole("link", {
        name: new RegExp(`Choose this Seed – \\$${tier} USD`),
      });
      expect(link).toHaveAttribute(
        "href",
        `/checkout/${tier}?utm_source=meta&fbclid=click&gateway=vendepay`,
      );
    }
  });

  it("remembers the offer URL so Back from checkout can restore it", () => {
    window.history.pushState({}, "", "/offer?utm_source=meta&fbclid=click");
    const { container } = render(<OfferPage />);
    revealOfferPitch(container);
    fireEvent.click(screen.getByRole("link", { name: /Choose this Seed – \$47 USD/ }));
    expect(window.sessionStorage.getItem(CHECKOUT_ORIGIN_KEY)).toBe(
      "/offer?utm_source=meta&fbclid=click",
    );
  });
});

describe("checkout browser Back", () => {
  it("returns to the saved offer step when the visitor presses Back", async () => {
    window.sessionStorage.setItem(CHECKOUT_ORIGIN_KEY, "/offer?utm_source=meta&fbclid=click");
    window.sessionStorage.setItem("planfaith_offer", JSON.stringify({ fromQuiz: true, name: "Ana" }));
    stubCheckoutWindow("/checkout/47?utm_source=meta&fbclid=click");
    render(<WhopEmbeddedCheckout tier="47" />);
    expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute(
      "href",
      "/offer?utm_source=meta&fbclid=click",
    );
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(vi.mocked(replaceLocation)).toHaveBeenCalledWith("/offer?utm_source=meta&fbclid=click");
    expect(window.sessionStorage.getItem("planfaith_offer")).toContain("Ana");
  });
});
