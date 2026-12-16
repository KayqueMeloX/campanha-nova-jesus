import { beforeEach, describe, expect, it, vi } from "vitest";

interface RouteConfig { server: { handlers: { POST: (context: { request: Request }) => Promise<Response> } } }
const state = vi.hoisted(() => ({ config: undefined as RouteConfig | undefined, meta: vi.fn(), save: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: RouteConfig) => { state.config = config; return config; } }));
vi.mock("@/lib/meta-capi", () => ({ sendMetaConversionEvent: state.meta }));
vi.mock("@/lib/meta-signals.server", () => ({ saveCheckoutSignals: state.save }));
import "@/routes/api/public/meta-event";

const LEAD = "64f1a2b3c4d5e6f708192a3b";
async function post(body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  const handler = state.config?.server.handlers.POST;
  if (!handler) throw new Error("Route handler was not registered");
  return handler({ request: new Request("https://jesuscristoapp.com/api/public/meta-event", {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "user-agent": "TestBrowser/1.0", "x-forwarded-for": "203.0.113.9, 10.0.0.1", ...headers },
  }) });
}
const checkout = {
  event_name: "InitiateCheckout", event_id: "ic_77_1800000000000", value: 77, currency: "USD",
  event_source_url: "https://jesuscristoapp.com/checkout/77", fbp: "fb.1.1700000000000.123", fbc: "fb.1.1700000000000.IwAR0abc",
  keys: [LEAD, "fbclid:IwAR0abc"],
};

describe("public Meta event endpoint", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.meta.mockResolvedValue({ events_received: 1 });
    state.save.mockResolvedValue(undefined);
  });

  it("sends InitiateCheckout with the browser's event id and saves the signals under each key", async () => {
    expect((await post(checkout)).status).toBe(204);
    const signals = { fbp: checkout.fbp, fbc: checkout.fbc, clientIpAddress: "203.0.113.9", clientUserAgent: "TestBrowser/1.0" };
    expect(state.meta).toHaveBeenCalledOnce();
    expect(state.meta).toHaveBeenCalledWith({
      eventName: "InitiateCheckout", eventId: checkout.event_id, eventSourceUrl: checkout.event_source_url,
      userData: signals, customData: { value: 77, currency: "USD" },
    });
    expect(state.save).toHaveBeenCalledWith(checkout.keys, signals);
  });
  it("sends Lead with its content name and stores nothing", async () => {
    expect((await post({ event_name: "Lead", event_id: "lead_1800000000000", content_name: "faith_quiz_complete", keys: [LEAD] })).status).toBe(204);
    expect(state.meta).toHaveBeenCalledWith(expect.objectContaining({ eventName: "Lead", eventId: "lead_1800000000000", customData: { content_name: "faith_quiz_complete" } }));
    expect(state.save).not.toHaveBeenCalled();
  });
  it.each([
    ["another event name", { ...checkout, event_name: "Purchase" }],
    ["a value above the limit", { ...checkout, value: 9999 }],
    ["a page on another site", { ...checkout, event_source_url: "https://evil.example/checkout" }],
    ["too many keys", { ...checkout, keys: Array.from({ length: 7 }, (_, i) => `k${i}`) }],
    ["a body over 4 KB", { ...checkout, event_source_url: `https://jesuscristoapp.com/?x=${"a".repeat(5000)}` }],
    ["text that is not JSON", "not json"],
  ])("ignores %s without an error", async (_label, body) => {
    expect((await post(body)).status).toBe(204);
    expect(state.meta).not.toHaveBeenCalled();
    expect(state.save).not.toHaveBeenCalled();
  });
  it("ignores a post from another website", async () => {
    expect((await post(checkout, { origin: "https://evil.example" })).status).toBe(204);
    expect(state.meta).not.toHaveBeenCalled();
  });
  it("answers 204 and logs no signal values when Meta or the database fails", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    state.meta.mockRejectedValue(new Error("meta down"));
    state.save.mockRejectedValue(new Error("Checkout signal save failed: 500"));
    expect((await post(checkout)).status).toBe(204);
    const logged = errors.mock.calls.map((c) => c.join(" ")).join("\n");
    expect(logged).not.toContain("203.0.113.9");
    expect(logged).not.toContain(checkout.fbp);
    errors.mockRestore();
  });
});
