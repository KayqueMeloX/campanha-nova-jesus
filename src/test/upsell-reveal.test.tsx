import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";
import { Route as activation } from "@/routes/faith-activation";
import { Route as journey } from "@/routes/faith-journey";
import { Route as protection } from "@/routes/faith-protection";
import { VENDEPAY_GATEWAY_KEY, rememberVendePayVisit } from "@/lib/vendepay-session";
import { VENDEPAY_UPSELL_LINKS } from "@/lib/vendepay-links";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => vi.fn(),
  redirect: (options: unknown) => options,
}));
vi.mock("@/lib/upsell-flow", () => ({
  rememberPurchase: vi.fn(),
  upsellCheckoutUrl: () => "/checkout",
  memberAppUrl: () => "/faith-app",
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = `${VENDEPAY_GATEWAY_KEY}=; Path=/; Max-Age=0`;
  window.history.replaceState({}, "", "/");
});

describe("earlier upsell offers", () => {
  it.each([
    { route: activation, seconds: 60, label: "Yes — add my 90-Day Activation Plan for $97" },
    { route: journey, seconds: 60, label: "Yes! Claim My Lifetime Sanctuary Pass ($37)" },
    { route: protection, seconds: 60, label: "Yes — add the 7 Holy Seals for $47" },
  ])("reveals $label at $seconds seconds of video, not before", ({ route, seconds, label }) => {
    const Page = route.options.component as ComponentType;
    const { container } = render(<Page />);
    const video = container.querySelector("video");
    if (!video) throw new Error("The upsell video must exist");
    const buyControls = () => [
      ...screen.queryAllByRole("link", { name: label }),
      ...screen.queryAllByRole("button", { name: label }),
    ];
    Object.defineProperty(video, "currentTime", { configurable: true, value: seconds - 1 });
    fireEvent.timeUpdate(video);
    expect(buyControls()).toHaveLength(0);
    Object.defineProperty(video, "currentTime", { configurable: true, value: seconds });
    fireEvent.timeUpdate(video);
    expect(buyControls().length).toBeGreaterThan(0);
    // Restarting the video after reveal must not hide the buyer's offer again.
    Object.defineProperty(video, "currentTime", { configurable: true, value: 0 });
    fireEvent.timeUpdate(video);
    expect(buyControls().length).toBeGreaterThan(0);
  });

  it.each([activation, journey, protection])(
    "lets the viewer play and pause without native seek controls",
    (route) => {
      const Page = route.options.component as ComponentType;
      const { container } = render(<Page />);
      const video = container.querySelector("video");
      if (!video) throw new Error("The upsell video must exist");
      expect(video).not.toHaveAttribute("controls");
      expect(video).toHaveAttribute("playsinline");
      expect(video).toHaveAttribute("disablepictureinpicture");
      expect(video.getAttribute("controlslist")).toContain("nodownload");
      expect(video.getAttribute("controlslist")).toContain("noplaybackrate");
    },
  );

  it("snaps a skip-ahead seek back so the offer cannot be revealed early", () => {
    const Page = activation.options.component as ComponentType;
    const { container } = render(<Page />);
    const video = container.querySelector("video");
    if (!video) throw new Error("The upsell video must exist");
    let currentTime = 10;
    Object.defineProperty(video, "currentTime", {
      configurable: true,
      get: () => currentTime,
      set: (value: number) => {
        currentTime = value;
      },
    });
    fireEvent.timeUpdate(video);
    currentTime = 60;
    fireEvent.seeking(video);
    expect(currentTime).toBe(10);
    fireEvent.timeUpdate(video);
    expect(
      screen.queryAllByRole("link", { name: "Yes — add my 90-Day Activation Plan for $97" }),
    ).toHaveLength(0);
    expect(
      screen.getByText("Keep watching — your next step will appear below the video."),
    ).toBeInTheDocument();
  });

  it.each([
    { route: activation, label: "Yes — add my 90-Day Activation Plan for $97" },
    { route: journey, label: "Yes! Claim My Lifetime Sanctuary Pass ($37)" },
    { route: protection, label: "Yes — add the 7 Holy Seals for $47" },
  ])("reveals $label if the upsell video fails to load", ({ route, label }) => {
    const Page = route.options.component as ComponentType;
    const { container } = render(<Page />);
    const video = container.querySelector("video");
    if (!video) throw new Error("The upsell video must exist");
    expect(
      screen.queryAllByRole("link", { name: label }).length +
        screen.queryAllByRole("button", { name: label }).length,
    ).toBe(0);
    fireEvent.error(video);
    expect(
      screen.queryAllByRole("link", { name: label }).length +
        screen.queryAllByRole("button", { name: label }).length,
    ).toBeGreaterThan(0);
  });
});

describe("VendePay upsell buttons", () => {
  it.each([
    {
      route: activation,
      path: "/faith-activation",
      label: "Yes — add my 90-Day Activation Plan for $97",
      href: VENDEPAY_UPSELL_LINKS.activation,
    },
    {
      route: journey,
      path: "/faith-journey",
      label: "Yes! Claim My Lifetime Sanctuary Pass ($37)",
      href: VENDEPAY_UPSELL_LINKS.journey,
    },
    {
      route: protection,
      path: "/faith-protection",
      label: "Yes — add the 7 Holy Seals for $47",
      href: VENDEPAY_UPSELL_LINKS.protection,
    },
  ])("keeps $path on its VendePay checkout after the 60-second reveal", ({ route, path, label, href }) => {
    rememberVendePayVisit("?utm_source=meta&fbclid=click");
    window.history.replaceState({}, "", path);
    const Page = route.options.component as ComponentType;
    const { container } = render(<Page />);
    const video = container.querySelector("video");
    if (!video) throw new Error("The upsell video must exist");
    Object.defineProperty(video, "currentTime", { configurable: true, value: 60 });
    fireEvent.timeUpdate(video);
    const links = screen.getAllByRole("link", { name: label });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.getAttribute("href") ?? "").toContain(href);
    }
    expect(screen.getByText("Payments are processed securely by VendePay.")).toBeInTheDocument();
  });
});
