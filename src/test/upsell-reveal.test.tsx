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
    { route: activation, seconds: 60, label: "YES — I want to continue my journey" },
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
      screen.queryAllByRole("link", { name: "YES — I want to continue my journey" }),
    ).toHaveLength(0);
    expect(
      screen.getByText("Keep watching — your next step will appear below the video."),
    ).toBeInTheDocument();
  });

  it.each([
    { route: activation, label: "YES — I want to continue my journey" },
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
      label: "YES — I want to continue my journey",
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

function revealOffer(route: { options: { component?: unknown } }) {
  const Page = route.options.component as ComponentType;
  const rendered = render(<Page />);
  const video = rendered.container.querySelector("video");
  if (!video) throw new Error("The upsell video must exist");
  Object.defineProperty(video, "currentTime", { configurable: true, value: 60 });
  fireEvent.timeUpdate(video);
  return rendered;
}

describe("upsell offer copy", () => {
  it("paints the shared warning bar solid red with white text", () => {
    revealOffer(activation);
    const banner = screen.getByText(/Do not close this page or press the back button/);
    expect(banner.className).toContain("bg-red-600");
    expect(banner.className).toContain("text-white");
    expect(screen.getByText(/Your order is confirmed/)).toBeInTheDocument();
  });

  it("shows the first upsell receive card without a $97 or $197 price", () => {
    revealOffer(activation);
    expect(screen.getByRole("heading", { name: "What you receive today" })).toBeInTheDocument();
    expect(screen.getByText("The 90-Day Sacred Activation Plan")).toBeInTheDocument();
    expect(screen.getByText("Three 30-day waves:")).toBeInTheDocument();
    expect(screen.getByText("Every day:")).toBeInTheDocument();
    expect(screen.getByText("A small Daily Action")).toBeInTheDocument();
    expect(screen.getByText("An Evening Sealing Prayer")).toBeInTheDocument();
    expect(screen.getByText("Added to your Members app")).toBeInTheDocument();
    expect(screen.getByText("One-time payment · Instant digital access · 7-day money-back guarantee")).toBeInTheDocument();
    expect(screen.getByText("No thanks, I'll try to apply my Blueprint on my own")).toBeInTheDocument();
    expect(screen.queryByText("$97")).toBeNull();
    expect(screen.queryByText("$197")).toBeNull();
    expect(screen.queryByText(/Regular price/)).toBeNull();
  });

  it("shows the $47 Heavenly Shield card without a third-party bank descriptor", () => {
    revealOffer(protection);
    expect(screen.getByRole("heading", { name: "Inside Heavenly Shield" })).toBeInTheDocument();
    expect(screen.getByText("The Seal of the Blood")).toBeInTheDocument();
    expect(screen.getByText("The Seal of Provision")).toBeInTheDocument();
    expect(screen.getByText("Every seal includes")).toBeInTheDocument();
    expect(screen.getByText("Psalm 91 closing prayer")).toBeInTheDocument();
    expect(screen.getByText("A 7-day prayer journey · Instant digital access · also sent by email")).toBeInTheDocument();
    expect(screen.getByText("$47")).toBeInTheDocument();
    expect(screen.getByText("One-time charge of $47.")).toBeInTheDocument();
    expect(screen.getByText("Instant digital access · Secure checkout · 7-day money-back guarantee")).toBeInTheDocument();
    expect(screen.getByText("No thanks, take me to my Sanctuary")).toBeInTheDocument();
    expect(screen.queryByText(/JARIK/i)).toBeNull();
  });

  it("keeps the Sanctuary lifetime offer on its existing price card", () => {
    revealOffer(journey);
    expect(screen.getAllByText("Sanctuary VIP Lifetime Pass").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$37").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Yes! Claim My Lifetime Sanctuary Pass ($37)").length).toBeGreaterThan(0);
  });
});
