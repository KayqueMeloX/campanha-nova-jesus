import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";
import { Route as vipBlessing } from "@/routes/vip-blessing";
import { VIP_REVEAL_SECONDS, VIP_UNLOCK_KEY } from "@/lib/vip-blessing";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
}));

function mockMediaPlayback() {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, "paused", { configurable: true, get: () => false });
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, "paused", { configurable: true, get: () => true });
    this.dispatchEvent(new Event("pause"));
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("VIP Blessing Sanctuary offer reveal", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, "", "/vip-blessing");
    mockMediaPlayback();
  });

  it("hides the three plan cards until real unmuted VSL playback reaches the pitch", () => {
    expect(VIP_REVEAL_SECONDS).toBe(60);
    const Page = vipBlessing.options.component as ComponentType;
    const { container } = render(<Page />);
    expect(screen.getByText("Your video has already started")).toBeTruthy();
    expect(screen.getByText("Click to listen")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeNull();
    const video = container.querySelector("video");
    if (!video) throw new Error("The VIP video must exist");
    expect(video.getAttribute("src")).toBe("/media/videos/vip-blessing-vsl.mp4");
    expect(video).not.toHaveAttribute("controls");
    expect(video.getAttribute("controlslist")).toContain("nodownload");
    expect(video.muted).toBe(true);

    Object.defineProperty(video, "currentTime", {
      configurable: true,
      writable: true,
      value: VIP_REVEAL_SECONDS,
    });
    fireEvent.timeUpdate(video);
    expect(screen.queryByText("MOST POPULAR")).toBeNull();
    expect(screen.queryByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Click to listen/i }));
    Object.defineProperty(video, "currentTime", {
      configurable: true,
      writable: true,
      value: VIP_REVEAL_SECONDS - 1,
    });
    fireEvent.timeUpdate(video);
    expect(screen.queryByText("MOST POPULAR")).toBeNull();
    Object.defineProperty(video, "currentTime", {
      configurable: true,
      writable: true,
      value: VIP_REVEAL_SECONDS,
    });
    fireEvent.timeUpdate(video);
    expect(screen.getByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /365-Day Royal Covenant & Family Vault/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /The Inner Circle — 1-Year VIP Blessing/ }),
    ).toBeTruthy();
    expect(screen.getByText("MOST POPULAR")).toBeTruthy();
    expect(screen.getByText("VIP INNER CIRCLE")).toBeTruthy();
    expect(localStorage.getItem(VIP_UNLOCK_KEY)).toBe("1");
    Object.defineProperty(video, "currentTime", { configurable: true, value: 0 });
    fireEvent.timeUpdate(video);
    expect(screen.getByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeTruthy();
  });

  it("shows the plans immediately for returning visitors and ?unlock=1", () => {
    localStorage.setItem(VIP_UNLOCK_KEY, "1");
    const Page = vipBlessing.options.component as ComponentType;
    render(<Page />);
    expect(screen.getByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeTruthy();
    cleanup();
    localStorage.clear();
    window.history.replaceState({}, "", "/vip-blessing?unlock=1");
    render(<Page />);
    expect(
      screen.getByRole("heading", { name: /365-Day Royal Covenant & Family Vault/ }),
    ).toBeTruthy();
  });

  it("still reveals the plans if the VSL fails to load", () => {
    const Page = vipBlessing.options.component as ComponentType;
    const { container } = render(<Page />);
    const video = container.querySelector("video");
    if (!video) throw new Error("The VIP video must exist");
    fireEvent.error(video);
    expect(screen.getByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeTruthy();
  });
});
