import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

const SCRIPT = readFileSync("public/media/vip-app-cta.js", "utf8");

function loadCta(): void {
  // The buyer app loads this file as a classic script; jsdom can run the same IIFE.
  new Function(SCRIPT)();
}

function mountHome(): HTMLElement {
  document.body.innerHTML = `
    <div id="react-root">
      <p>Today's Living Word</p>
      <p>Draw Today's Archangel Word</p>
    </div>
  `;
  return document.getElementById("react-root")!;
}

afterEach(() => {
  document.body.innerHTML = "";
  document.head.querySelector("#mfs-vip-blessing-cta-style")?.remove();
  delete (window as Window & { __mfsVipCtaStarted?: boolean }).__mfsVipCtaStarted;
  vi.useRealTimers();
});

describe("VIP app home CTA", () => {
  it("mounts the button on a body host that survives a React root wipe", async () => {
    vi.useFakeTimers();
    const root = mountHome();
    loadCta();
    const button = document.getElementById("mfs-vip-blessing-cta");
    const host = document.getElementById("mfs-vip-blessing-host");
    expect(button).toBeTruthy();
    expect(host?.parentElement).toBe(document.body);
    expect(host?.getAttribute("data-visible")).toBe("1");

    root.remove();
    document.body.insertAdjacentHTML("beforeend", `<div id="react-root"><p>Today's Living Word</p></div>`);
    await vi.advanceTimersByTimeAsync(350);
    expect(document.getElementById("mfs-vip-blessing-cta")).toBeTruthy();
    expect(document.getElementById("mfs-vip-blessing-host")?.parentElement).toBe(document.body);
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBe("1");
  });

  it("hides the button on other tabs and shows it again on Home", async () => {
    vi.useFakeTimers();
    mountHome();
    loadCta();
    document.getElementById("react-root")!.innerHTML = "<p>Library Vault</p>";
    await vi.advanceTimersByTimeAsync(500);
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBeNull();

    document.getElementById("react-root")!.innerHTML = "<p>Today's Living Word</p>";
    await vi.advanceTimersByTimeAsync(350);
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBe("1");
  });
});
