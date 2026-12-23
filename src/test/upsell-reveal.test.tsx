import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";
import { Route as activation } from "@/routes/faith-activation";
import { Route as journey } from "@/routes/faith-journey";
import { Route as protection } from "@/routes/faith-protection";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => vi.fn(),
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
});

describe("earlier upsell offers", () => {
  it.each([
    { route: activation, seconds: 120, label: "Yes — add my 90-Day Activation Plan for $97" },
    { route: journey, seconds: 180, label: "Yes! Claim My Lifetime Sanctuary Pass ($37)" },
    { route: protection, seconds: 120, label: "Yes — add the 7 Holy Seals for $47" },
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
});