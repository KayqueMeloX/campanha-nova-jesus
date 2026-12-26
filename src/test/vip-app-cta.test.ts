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
      <p style="text-transform:uppercase">Today's Living Word</p>
      <p>Draw Today's Archangel Word</p>
    </div>
  `;
  return document.getElementById("react-root")!;
}

function mountLogin(): void {
  document.body.innerHTML = `
    <div id="react-root">
      <h1>My Faith Sanctuary</h1>
      <button type="submit">Enter My Sanctuary →</button>
    </div>
  `;
}

afterEach(() => {
  document.body.innerHTML = "";
  Reflect.deleteProperty(document.body, "innerText");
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

  it("keeps the home CTA visible when innerText uppercases the living-word heading", async () => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <div id="react-root">
        <p style="text-transform:uppercase">Today's Living Word</p>
      </div>
    `;
    Object.defineProperty(document.body, "innerText", {
      configurable: true,
      get() {
        return "TODAY'S LIVING WORD";
      },
    });
    loadCta();
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBe("1");
    await vi.advanceTimersByTimeAsync(1000);
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBe("1");
  });

  it("does not flash the CTA on the login shell", async () => {
    vi.useFakeTimers();
    mountLogin();
    loadCta();
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBeNull();
    await vi.advanceTimersByTimeAsync(1000);
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBeNull();
  });

  it("hides immediately on the 21-Day view so the back button stays clear", async () => {
    vi.useFakeTimers();
    mountHome();
    loadCta();
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBe("1");

    document.getElementById("react-root")!.innerHTML = `
      <button type="button">← Back to Sanctuary Home</button>
      <h1>21-Day Activation Journey</h1>
    `;
    await vi.advanceTimersByTimeAsync(0);
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBeNull();
    expect(document.body.getAttribute("data-mfs-vip-cta")).toBeNull();
  });

  it("hides while a fullscreen ritual overlay is open on Home", async () => {
    vi.useFakeTimers();
    mountHome();
    loadCta();
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div style="position:fixed;inset:0;z-index:99999"><button type="button">✕ Exit</button></div>`,
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(document.getElementById("mfs-vip-blessing-host")?.getAttribute("data-visible")).toBeNull();
  });

  it("pins the members header below the visible home CTA", async () => {
    vi.useFakeTimers();
    mountHome();
    document.getElementById("react-root")!.insertAdjacentHTML(
      "afterbegin",
      `<div style="position: sticky; top: 0px; z-index: 100;">My Faith Sanctuary</div>`,
    );
    loadCta();
    expect(document.body.getAttribute("data-mfs-vip-cta")).toBe("1");
    const style = document.getElementById("mfs-vip-blessing-cta-style")?.textContent || "";
    expect(style).toContain("data-mfs-vip-cta");
    expect(style).toContain("--mfs-vip-cta-offset");
  });
});
