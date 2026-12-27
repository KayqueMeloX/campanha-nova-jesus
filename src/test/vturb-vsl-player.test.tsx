import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VturbVslPlayer } from "@/components/vsl/VturbVslPlayer";
import { VIP_VSL_PROGRESS_KEY } from "@/lib/vip-blessing";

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

function playerVideo(container: HTMLElement) {
  const video = container.querySelector("video");
  if (!video) throw new Error("The VSL video must exist");
  return video;
}

beforeEach(() => {
  localStorage.clear();
  mockMediaPlayback();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("VTurb VSL player", () => {
  it("autoplays a muted looping preview with the unmute overlay and no progress bar", () => {
    const { container } = render(
      <VturbVslPlayer
        src="/media/videos/vip-blessing-vsl.mp4"
        poster="/media/vip/vip-blessing-poster.jpg"
      />,
    );
    const video = playerVideo(container);
    expect(video).toHaveAttribute("autoplay");
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute("loop");
    expect(video).toHaveAttribute("playsinline");
    expect(video).not.toHaveAttribute("controls");
    expect(video).toHaveAttribute("disablepictureinpicture");
    expect(video.getAttribute("controlslist")).toContain("nodownload");
    expect(video.getAttribute("controlslist")).toContain("noplaybackrate");
    expect(screen.getByText("Your video has already started")).toBeInTheDocument();
    expect(screen.getByText("Click to listen")).toBeInTheDocument();
    expect(screen.queryByTestId("vturb-progress")).toBeNull();
  });

  it("unmutes from 0:00, drops looping, and reports only real playback progress", () => {
    const onRealProgress = vi.fn();
    const { container } = render(
      <VturbVslPlayer src="/media/videos/vip-blessing-vsl.mp4" onRealProgress={onRealProgress} />,
    );
    const video = playerVideo(container);
    Object.defineProperty(video, "duration", { configurable: true, value: 100 });
    Object.defineProperty(video, "currentTime", { configurable: true, writable: true, value: 40 });
    fireEvent.timeUpdate(video);
    expect(onRealProgress).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Click to listen/i }));
    expect(video.muted).toBe(false);
    expect(video.loop).toBe(false);
    expect(video.currentTime).toBe(0);
    expect(screen.queryByText("Your video has already started")).toBeNull();
    expect(screen.getByTestId("vturb-progress")).toBeInTheDocument();

    Object.defineProperty(video, "currentTime", { configurable: true, writable: true, value: 25 });
    fireEvent.timeUpdate(video);
    expect(onRealProgress).toHaveBeenCalledWith(25);
    expect(screen.getByTestId("vturb-progress-fill")).toHaveStyle({ width: "50%" });
  });

  it("pauses with the continue overlay and blocks skip-ahead seeks", () => {
    const { container } = render(<VturbVslPlayer src="/media/videos/vip-blessing-vsl.mp4" />);
    const video = playerVideo(container);
    fireEvent.click(screen.getByRole("button", { name: /Click to listen/i }));

    let currentTime = 12;
    Object.defineProperty(video, "currentTime", {
      configurable: true,
      get: () => currentTime,
      set: (value: number) => {
        currentTime = value;
      },
    });
    fireEvent.timeUpdate(video);
    currentTime = 48;
    fireEvent.seeking(video);
    expect(currentTime).toBe(12);

    fireEvent.click(video);
    expect(screen.getByText("Video paused")).toBeInTheDocument();
    expect(screen.getByText("Click to continue watching")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Click to continue watching/i }));
    expect(screen.queryByText("Video paused")).toBeNull();
  });

  it("blocks the context menu and seek keys", () => {
    const { container } = render(<VturbVslPlayer src="/media/videos/vip-blessing-vsl.mp4" />);
    const video = playerVideo(container);
    const context = fireEvent.contextMenu(video);
    expect(context).toBe(false);
    const key = fireEvent.keyDown(video, { key: "ArrowRight" });
    expect(key).toBe(false);
  });

  it("offers continue or restart when a returning visitor has saved progress", () => {
    localStorage.setItem(VIP_VSL_PROGRESS_KEY, JSON.stringify({ seconds: 22, duration: 103 }));
    const { container } = render(
      <VturbVslPlayer src="/media/videos/vip-blessing-vsl.mp4" storageKey={VIP_VSL_PROGRESS_KEY} />,
    );
    const video = playerVideo(container);
    expect(screen.getByRole("button", { name: "Continue watching" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Watch from the beginning" })).toBeInTheDocument();
    expect(screen.queryByText("Click to listen")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Continue watching" }));
    expect(video.muted).toBe(false);
    expect(video.currentTime).toBe(22);
    expect(screen.getByTestId("vturb-progress")).toBeInTheDocument();
  });

  it("restarts from the beginning when the returning visitor chooses that path", () => {
    localStorage.setItem(VIP_VSL_PROGRESS_KEY, JSON.stringify({ seconds: 22, duration: 103 }));
    const { container } = render(
      <VturbVslPlayer src="/media/videos/vip-blessing-vsl.mp4" storageKey={VIP_VSL_PROGRESS_KEY} />,
    );
    const video = playerVideo(container);
    fireEvent.click(screen.getByRole("button", { name: "Watch from the beginning" }));
    expect(video.muted).toBe(false);
    expect(video.currentTime).toBe(0);
  });

  it("saves watched time after 10 seconds and clears it when the video ends", () => {
    const onEnded = vi.fn();
    const { container } = render(
      <VturbVslPlayer
        src="/media/videos/vip-blessing-vsl.mp4"
        storageKey={VIP_VSL_PROGRESS_KEY}
        onEnded={onEnded}
      />,
    );
    const video = playerVideo(container);
    fireEvent.click(screen.getByRole("button", { name: /Click to listen/i }));
    Object.defineProperty(video, "duration", { configurable: true, value: 103 });
    Object.defineProperty(video, "currentTime", { configurable: true, writable: true, value: 14 });
    fireEvent.timeUpdate(video);
    expect(JSON.parse(localStorage.getItem(VIP_VSL_PROGRESS_KEY) || "null")).toEqual({
      seconds: 14,
      duration: 103,
    });
    fireEvent.ended(video);
    expect(localStorage.getItem(VIP_VSL_PROGRESS_KEY)).toBeNull();
    expect(onEnded).toHaveBeenCalledTimes(1);
  });
});
