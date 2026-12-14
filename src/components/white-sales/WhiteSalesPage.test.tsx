import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { searchStr: string } }) => string;
  }) => select({ location: { searchStr: "?utm_source=ads&fbclid=click&ref=internal" } }),
}));

import { whopCheckout } from "@/config/whop-checkout";
import { ImprintContent, RefundContent } from "@/components/white-sales/legal";
import { WhiteFrame } from "@/components/white-sales/WhiteFrame";
import { WhiteSalesPage } from "@/components/white-sales/WhiteSalesPage";

const ORIGINAL = { ...whopCheckout };

afterEach(() => {
  Object.assign(whopCheckout, ORIGINAL);
});

describe("White sales page", () => {
  it("lists the four kits with prices and disables buy buttons while checkout URLs are empty", () => {
    render(<WhiteSalesPage />);

    expect(
      screen.getByRole("heading", { name: "Seed of Faith prayer guides" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Seed of Faith Essential Blessing Kit" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Family and Provision Kit" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Restoration Kit" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Complete Kingdom Kit" })).toBeInTheDocument();
    expect(screen.getByText("$27")).toBeInTheDocument();
    expect(screen.getByText("$47")).toBeInTheDocument();
    expect(screen.getByText("$77")).toBeInTheDocument();
    expect(screen.getByText("$100")).toBeInTheDocument();

    for (const key of ["seed", "roots", "harvest", "legacy"] as const) {
      expect(screen.getByTestId(`buy-${key}`)).toBeDisabled();
    }
    expect(screen.queryByRole("link", { name: /Buy for \$/ })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Delivered by email/)).toHaveLength(4);

    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/digistore|mundpay|whop|lifetime|countdown|webhook|\bfree\b/i);
  });

  it("passes utm parameters and fbclid through to a configured checkout URL", () => {
    whopCheckout.seed = "https://checkout.example/seed?plan=1";
    render(<WhiteSalesPage />);

    expect(screen.getByRole("link", { name: "Buy for $27" })).toHaveAttribute(
      "href",
      "https://checkout.example/seed?plan=1&utm_source=ads&fbclid=click",
    );
    expect(screen.getByTestId("buy-roots")).toBeDisabled();
  });
});

describe("White legal pages", () => {
  it("shows the seller imprint and the 60-day refund contact without a gateway name", () => {
    render(
      <WhiteFrame>
        <ImprintContent />
        <RefundContent />
      </WhiteFrame>,
    );

    const text = document.body.textContent ?? "";
    expect(text).toContain("Kayque Melo (sole trader)");
    expect(text).toContain("Rua Dr. Francisco Sá Carneiro 75");
    expect(text).toContain("2120-230 Foros de Salvaterra");
    expect(text).toContain("Portugal");
    expect(screen.getByRole("link", { name: "+351 966 979 710" })).toHaveAttribute(
      "href",
      "tel:+351966979710",
    );
    expect(
      screen.getAllByRole("link", { name: "support.fakko.solutions@gmail.com" }).length,
    ).toBeGreaterThan(0);
    expect(text).toMatch(/60-day money-back guarantee/i);
    expect(text).not.toMatch(/digistore|mundpay|whop/i);
  });
});
