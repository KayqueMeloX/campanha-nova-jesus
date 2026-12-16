import { afterEach, describe, expect, it, vi } from "vitest";
import { sendMetaConversionEvent } from "./meta-capi";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("Meta CAPI credential handling", () => {
  it("does not use an embedded credential when no server credential is available", async () => {
    vi.stubEnv("META_ACCESS_TOKEN", "");
    vi.stubEnv("META_ADS_API_KEY", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi.fn();
    vi.stubGlobal("fetch", send);
    expect(await sendMetaConversionEvent({ eventName: "Purchase" })).toBeNull();
    expect(send).not.toHaveBeenCalled();
  });
  it("uses the managed Meta credential at call time", async () => {
    vi.stubEnv("META_ACCESS_TOKEN", "");
    vi.stubEnv("META_ADS_API_KEY", "test-only-managed-meta");
    vi.stubEnv("META_PIXEL_ID", "12345");
    const send = vi.fn().mockResolvedValue(new Response('{"events_received":1}'));
    vi.stubGlobal("fetch", send);
    expect(await sendMetaConversionEvent({ eventName: "Purchase" })).toEqual({ events_received: 1 });
    expect(send).toHaveBeenCalledWith(
      "https://graph.facebook.com/v19.0/12345/events?access_token=test-only-managed-meta",
      expect.objectContaining({ method: "POST" }),
    );
  });
  it("sends hashed phone digits and first/last name, and never the placeholder name", async () => {
    vi.stubEnv("META_ADS_API_KEY", "test-only-managed-meta");
    const send = vi.fn().mockImplementation(async () => new Response('{"events_received":1}'));
    vi.stubGlobal("fetch", send);
    const userDataOf = (call: number) => (JSON.parse(String(send.mock.calls[call]?.[1]?.body)) as { data: { user_data: Record<string, string[] | string> }[] }).data[0]!.user_data;
    await sendMetaConversionEvent({ eventName: "Purchase", userData: { email: "Buyer@Example.test", phone: "+1 (555) 010-9999", name: "  Mary Ann SMITH " } });
    const sent = userDataOf(0);
    const [ph, fn, ln] = await Promise.all(["15550109999", "mary", "smith"].map(async (v) =>
      Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), (b) => b.toString(16).padStart(2, "0")).join("")));
    expect(sent["ph"]).toEqual([ph]);
    expect(sent["fn"]).toEqual([fn]);
    expect(sent["ln"]).toEqual([ln]);
    expect(sent["em"]).toHaveLength(1);
    expect(JSON.stringify(sent)).not.toMatch(/mary|smith|5550109999/i);
    await sendMetaConversionEvent({ eventName: "Purchase", userData: { email: "buyer@example.test", phone: "", name: "Blessed Friend" } });
    expect(Object.keys(userDataOf(1))).toEqual(["em"]);
  });
});
