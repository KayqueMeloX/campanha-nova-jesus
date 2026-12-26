import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";
import { Route as vipBlessing } from "@/routes/vip-blessing";
import { VIP_REVEAL_SECONDS, VIP_UNLOCK_KEY } from "@/lib/vip-blessing";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
}));

afterEach(cleanup);

describe("VIP Blessing Sanctuary offer reveal", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, "", "/vip-blessing");
  });

  it("hides the three plan cards until the VSL pitch, then keeps them unlocked", () => {
    expect(VIP_REVEAL_SECONDS).toBe(60);
    const Page = vipBlessing.options.component as ComponentType;
    const { container } = render(<Page />);
    expect(screen.getByText("Tap to Watch Your Private Blessing Message")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeNull();
    const video = container.querySelector("video");
    if (!video) throw new Error("The VIP video must exist");
    expect(video.getAttribute("src")).toBe("/media/videos/vip-blessing-vsl.mp4");
    expect(video).not.toHaveAttribute("controls");
    expect(video.getAttribute("controlslist")).toContain("nodownload");
    Object.defineProperty(video, "currentTime", { configurable: true, value: VIP_REVEAL_SECONDS - 1 });
    fireEvent.timeUpdate(video);
    expect(screen.queryByText("MOST POPULAR")).toBeNull();
    Object.defineProperty(video, "currentTime", { configurable: true, value: VIP_REVEAL_SECONDS });
    fireEvent.timeUpdate(video);
    expect(screen.getByRole("heading", { name: /The 40-Day Breakthrough Sanctuary/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /365-Day Royal Covenant & Family Vault/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /The Inner Circle — 1-Year VIP Blessing/ })).toBeTruthy();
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
    expect(screen.getByRole("heading", { name: /365-Day Royal Covenant & Family Vault/ })).toBeTruthy();
  });
});
