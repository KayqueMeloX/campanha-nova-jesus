import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { ROOT_ENTRY_SCRIPT } from "./root-entry";

function runEntry(pathname: string, search: string, hash = "") {
  const replace = vi.fn();
  const forbiddenStorage = {
    getItem: () => { throw new Error("Entry must not read saved attribution"); },
  };
  runInNewContext(ROOT_ENTRY_SCRIPT, {
    window: { location: { pathname, search, hash, replace }, localStorage: forbiddenStorage },
    localStorage: forbiddenStorage,
  });
  return replace;
}

describe("root entry redirect", () => {
  it.each(["?/", "?utm", "?utm_source=FB", "?fbclid=click-123", "?unknown=value"])(
    "redirects any non-empty search unchanged: %s", (search) => {
      expect(runEntry("/", search)).toHaveBeenCalledExactlyOnceWith(`/quiz${search}`);
    },
  );
  it("preserves encoded values, repeated parameters, empty values and hash byte-for-byte", () => {
    const search = "?utm_campaign=Name%7C123&utm_content=a+b&utm_content=c%20d&empty=&sck=x%2Fy";
    expect(runEntry("/", search, "#part%202")).toHaveBeenCalledExactlyOnceWith(
      `/quiz${search}#part%202`,
    );
  });
  it("keeps a clean root on the storefront without reading saved attribution", () => {
    expect(runEntry("/", "")).not.toHaveBeenCalled();
  });
  it("keeps hash-only catalog navigation on the storefront", () => {
    expect(runEntry("/", "", "#catalog")).not.toHaveBeenCalled();
  });
  it.each(["/quiz", "/offer", "/checkout/47", "/support"])(
    "does not redirect other pages or cause loops: %s", (pathname) => {
      expect(runEntry(pathname, "?utm_source=FB", "#step")).not.toHaveBeenCalled();
    },
  );
});