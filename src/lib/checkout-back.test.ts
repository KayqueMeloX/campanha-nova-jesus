import { afterEach, describe, expect, it, vi } from "vitest";
import { replaceLocation } from "@/lib/browser-nav";
import {
  CHECKOUT_BACK_GUARD,
  CHECKOUT_ORIGIN_KEY,
  checkoutReturnHref,
  installCheckoutBackGuard,
  rememberCheckoutOrigin,
} from "./checkout-back";

vi.mock("@/lib/browser-nav", () => ({
  assignLocation: vi.fn(),
  replaceLocation: vi.fn(),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(replaceLocation).mockClear();
  window.sessionStorage.clear();
  window.history.replaceState({}, "", "/");
});

describe("checkout return path", () => {
  it("restores the saved pricing page with its query string", () => {
    rememberCheckoutOrigin(`${window.location.origin}/offer?utm_source=meta&fbclid=click`);
    expect(window.sessionStorage.getItem(CHECKOUT_ORIGIN_KEY)).toBe(
      "/offer?utm_source=meta&fbclid=click",
    );
    expect(checkoutReturnHref("utm_source=other")).toBe("/offer?utm_source=meta&fbclid=click");
  });

  it("returns White Page and recovery visits to the page that opened checkout", () => {
    rememberCheckoutOrigin(`${window.location.origin}/?utm_source=fb`);
    expect(checkoutReturnHref("")).toBe("/?utm_source=fb");
    window.sessionStorage.clear();
    rememberCheckoutOrigin(`${window.location.origin}/payment-help?utm_campaign=Christmas`);
    expect(checkoutReturnHref("")).toBe("/payment-help?utm_campaign=Christmas");
  });

  it("ignores checkout hops and falls back to the offer with campaign params", () => {
    rememberCheckoutOrigin(`${window.location.origin}/checkout/47?utm_source=meta`);
    expect(window.sessionStorage.getItem(CHECKOUT_ORIGIN_KEY)).toBeNull();
    expect(checkoutReturnHref("?utm_source=meta&seed=47&fbclid=click")).toBe(
      "/offer?utm_source=meta&fbclid=click",
    );
  });
});

describe("checkout Back guard", () => {
  it("keeps a parent history entry and sends the first Back to the pricing page", () => {
    window.history.replaceState({ keep: true }, "", "/checkout/47?utm_source=meta");
    const stop = installCheckoutBackGuard("/offer?utm_source=meta");
    expect(window.history.state).toEqual(expect.objectContaining({ [CHECKOUT_BACK_GUARD]: true }));

    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(replaceLocation).toHaveBeenCalledExactlyOnceWith("/offer?utm_source=meta");
    stop();
  });

  it("re-arms the guard after iframe history grows so Back is not swallowed", () => {
    vi.useFakeTimers();
    window.history.replaceState({}, "", "/checkout/27");
    const stop = installCheckoutBackGuard("/offer");
    window.history.pushState({ iframe: true }, "", "/checkout/27");
    vi.advanceTimersByTime(250);
    expect(window.history.state).toEqual(expect.objectContaining({ [CHECKOUT_BACK_GUARD]: true }));
    stop();
    vi.useRealTimers();
  });
});
