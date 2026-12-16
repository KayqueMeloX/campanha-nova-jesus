import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OfferPage } from "@/routes/offer";

afterEach(() => { cleanup(); vi.restoreAllMocks(); window.sessionStorage.clear(); });

describe("offer back navigation", () => {
  it("does not add a Back trap or redirect a saved checkout return", () => {
    window.sessionStorage.setItem("faith_checkout_return", "utm_source=recovery");
    const push = vi.spyOn(window.history, "pushState");
    const listeners = vi.spyOn(window, "addEventListener");
    render(<OfferPage />);
    expect(push).not.toHaveBeenCalled();
    expect(listeners.mock.calls.some(([event]) => event === "popstate" || event === "pageshow")).toBe(false);
  });
});
