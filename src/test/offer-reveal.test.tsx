import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OfferPage } from "@/routes/offer";

const VIEWPORT_HEIGHT = 768;

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

beforeEach(() => {
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    writable: true,
    value: VIEWPORT_HEIGHT,
  });
});

function offerVideo(container: HTMLElement) {
  const video = container.querySelector("video");
  if (!video) throw new Error("The offer video must exist");
  return video;
}

function pitch() {
  return document.getElementById("offerPitch");
}

function mockRect(element: Element, top: number, height: number) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: top,
    top,
    bottom: top + height,
    left: 0,
    right: 360,
    width: 360,
    height,
    toJSON() {
      return {};
    },
  } as DOMRect);
}

function mockPitchBelowTheFold(container: HTMLElement) {
  const pitchEl = pitch();
  if (!pitchEl) throw new Error("The offer pitch must exist");
  mockRect(offerVideo(container), 96, 640);
  mockRect(pitchEl, VIEWPORT_HEIGHT + 24, 900);
}

async function flushRevealScroll() {
  await act(async () => {
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

describe("offer pitch reveal", () => {
  it("keeps kits and offer content hidden until the VSL reaches 90 seconds", () => {
    const { container } = render(<OfferPage />);
    const video = offerVideo(container);

    expect(pitch()).toHaveAttribute("hidden");
    expect(screen.queryByRole("heading", { name: "Make your choice now" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Your themes for reflection:" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Seed of Faith — $27" })).toBeNull();

    Object.defineProperty(video, "currentTime", { configurable: true, value: 89 });
    fireEvent.timeUpdate(video);
    expect(pitch()).toHaveAttribute("hidden");
    expect(screen.queryByRole("heading", { name: "Make your choice now" })).toBeNull();

    Object.defineProperty(video, "currentTime", { configurable: true, value: 90 });
    fireEvent.timeUpdate(video);
    expect(pitch()).not.toHaveAttribute("hidden");
    expect(screen.getByRole("heading", { name: "Make your choice now" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Your themes for reflection:" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Seed of Faith — $27" })).toBeInTheDocument();
  });

  it("reveals immediately when the viewer seeks past 90 seconds", () => {
    const { container } = render(<OfferPage />);
    const video = offerVideo(container);

    Object.defineProperty(video, "currentTime", { configurable: true, value: 91 });
    fireEvent.seeked(video);
    expect(pitch()).not.toHaveAttribute("hidden");
    expect(screen.getByRole("heading", { name: "Make your choice now" })).toBeInTheDocument();
  });

  it("keeps the pitch visible if the video loops or seeks backward", () => {
    const { container } = render(<OfferPage />);
    const video = offerVideo(container);

    Object.defineProperty(video, "currentTime", { configurable: true, value: 90 });
    fireEvent.timeUpdate(video);
    expect(screen.getByRole("heading", { name: "Make your choice now" })).toBeInTheDocument();

    Object.defineProperty(video, "currentTime", { configurable: true, value: 0 });
    fireEvent.timeUpdate(video);
    fireEvent.seeked(video);
    expect(pitch()).not.toHaveAttribute("hidden");
    expect(screen.getByRole("heading", { name: "Make your choice now" })).toBeInTheDocument();
  });

  it("reveals the offers if the video fails to load", () => {
    const { container } = render(<OfferPage />);
    const video = offerVideo(container);

    expect(pitch()).toHaveAttribute("hidden");
    fireEvent.error(video);
    expect(pitch()).not.toHaveAttribute("hidden");
    expect(screen.getByRole("heading", { name: "Make your choice now" })).toBeInTheDocument();
  });
});

describe("offer pitch reveal scroll", () => {
  it("does not scroll before the VSL reaches 90 seconds", async () => {
    const scrollBy = vi.fn();
    Object.defineProperty(window, "scrollBy", {
      configurable: true,
      writable: true,
      value: scrollBy,
    });

    const { container } = render(<OfferPage />);
    const video = offerVideo(container);
    mockPitchBelowTheFold(container);

    Object.defineProperty(video, "currentTime", { configurable: true, value: 89 });
    fireEvent.timeUpdate(video);
    await flushRevealScroll();

    expect(pitch()).toHaveAttribute("hidden");
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("smooth-scrolls downward once when the VSL reaches 90 seconds", async () => {
    const scrollBy = vi.fn();
    Object.defineProperty(window, "scrollBy", {
      configurable: true,
      writable: true,
      value: scrollBy,
    });

    const { container } = render(<OfferPage />);
    const video = offerVideo(container);

    Object.defineProperty(video, "currentTime", { configurable: true, value: 90 });
    fireEvent.timeUpdate(video);
    mockPitchBelowTheFold(container);
    await flushRevealScroll();

    await waitFor(() => {
      expect(scrollBy).toHaveBeenCalledTimes(1);
    });
    expect(scrollBy).toHaveBeenCalledWith(
      expect.objectContaining({
        top: expect.any(Number),
        behavior: "smooth",
      }),
    );
    const [{ top }] = scrollBy.mock.calls[0] as [{ top: number }];
    expect(top).toBeGreaterThan(0);
    expect(pitch()).not.toHaveAttribute("hidden");
  });

  it("does not scroll again on later timeupdate events past 90 seconds", async () => {
    const scrollBy = vi.fn();
    Object.defineProperty(window, "scrollBy", {
      configurable: true,
      writable: true,
      value: scrollBy,
    });

    const { container } = render(<OfferPage />);
    const video = offerVideo(container);

    Object.defineProperty(video, "currentTime", { configurable: true, value: 90 });
    fireEvent.timeUpdate(video);
    mockPitchBelowTheFold(container);
    await flushRevealScroll();

    await waitFor(() => {
      expect(scrollBy).toHaveBeenCalledTimes(1);
    });

    Object.defineProperty(video, "currentTime", { configurable: true, value: 105 });
    fireEvent.timeUpdate(video);
    fireEvent.seeked(video);
    await flushRevealScroll();

    expect(scrollBy).toHaveBeenCalledTimes(1);
  });

  it("does not scroll when the top of the pitch is already well inside the viewport", async () => {
    const scrollBy = vi.fn();
    Object.defineProperty(window, "scrollBy", {
      configurable: true,
      writable: true,
      value: scrollBy,
    });

    const { container } = render(<OfferPage />);
    const video = offerVideo(container);

    Object.defineProperty(video, "currentTime", { configurable: true, value: 90 });
    fireEvent.timeUpdate(video);

    const pitchEl = pitch();
    if (!pitchEl) throw new Error("The offer pitch must exist");
    mockRect(video, 40, 280);
    mockRect(pitchEl, 180, 900);
    await flushRevealScroll();
    await flushRevealScroll();

    expect(pitch()).not.toHaveAttribute("hidden");
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
