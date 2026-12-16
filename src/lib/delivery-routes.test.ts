import { Blob as NodeBlob } from "node:buffer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memberToken, signedDownloadPath } from "./delivery-gating";

type Handler = (context: { request: Request }) => Promise<Response>;
const state = vi.hoisted(() => ({ routes: new Map<string, { server: { handlers: { GET: Handler } } }>(), download: vi.fn(), order: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: (path: string) => (config: { server: { handlers: { GET: Handler } } }) => { state.routes.set(path, config); return config; },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    storage: { from: () => ({ download: state.download }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: state.order }) }) }),
  },
}));
import "@/routes/api/public/download";
import "@/routes/api/public/delivery";
import "@/routes/api/public/member-access";

const SECRET = "test-only-download-signing-secret-000001";
const FILE = "The-60-Sacred-Prayers-Archangel-Michael.pdf";
const get = (path: string) => {
  const route = state.routes.get(path.split("?")[0] ?? "");
  if (!route) throw new Error(`No route for ${path}`);
  return route.server.handlers.GET({ request: new Request(`https://example.test${path}`) });
};
const gatingOn = () => { vi.stubEnv("DELIVERY_GATING", "true"); vi.stubEnv("DOWNLOAD_SIGNING_SECRET", SECRET); };

describe("delivery routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DELIVERY_GATING", "");
    vi.stubEnv("DOWNLOAD_SIGNING_SECRET", SECRET);
    state.download.mockResolvedValue({ data: new NodeBlob(["%PDF-test"], { type: "application/pdf" }), error: null });
    state.order.mockResolvedValue({ data: { items: [{ title: "Your 60 Sacred Prayers", pdf: FILE }] }, error: null });
  });
  afterEach(() => { vi.unstubAllEnvs(); });

  it("gating off: downloads go to the public file and nothing is locked", async () => {
    const res = await get(`/api/public/download?f=${FILE}`);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`https://example.test/media/ebooks/${FILE}`);
    expect(await (await get("/api/public/member-access")).json()).toEqual({ gating: false, ok: true });
    expect(await (await get("/api/public/delivery?order_id=o1")).json()).toEqual({ gating: false, files: [], appUrl: null });
    expect(state.order).not.toHaveBeenCalled();
  });
  it("gating on: an unsigned or expired download is sent to support", async () => {
    gatingOn();
    for (const path of [`/api/public/download?f=${FILE}`, `/api/public/download?f=${FILE}&exp=1&sig=abc`, await signedDownloadPath(FILE, SECRET, Date.now() - 8 * 24 * 3600 * 1000)]) {
      const res = await get(path);
      expect(res.status).toBe(302);
      expect(res.headers.get("location")).toBe("https://example.test/support");
    }
    expect(state.download).not.toHaveBeenCalled();
  });
  it("gating on: a signed link serves the guide from private storage", async () => {
    gatingOn();
    const res = await get(await signedDownloadPath(FILE, SECRET));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(await res.text()).toBe("%PDF-test");
    expect(state.download).toHaveBeenCalledWith(FILE);
  });
  it("gating on: the members app needs a signed token, not paid=true", async () => {
    gatingOn();
    expect(await (await get("/api/public/member-access")).json()).toEqual({ gating: true, ok: false });
    expect(await (await get("/api/public/member-access?t=true")).json()).toEqual({ gating: true, ok: false });
    expect(await (await get(`/api/public/member-access?t=${await memberToken(SECRET)}`)).json()).toEqual({ gating: true, ok: true });
  });
  it("gating on: only a recorded paid order gets signed links", async () => {
    gatingOn();
    const paid = await (await get("/api/public/delivery?order_id=o1")).json() as { gating: boolean; files: { url: string }[]; appUrl: string };
    expect(paid.gating).toBe(true);
    expect(paid.files[0]?.url).toMatch(/^\/api\/public\/download\?f=.+&exp=\d+&sig=[0-9a-f]{64}$/);
    expect(paid.appUrl).toMatch(/^\/faith-app\?mt=/);
    state.order.mockResolvedValue({ data: null, error: null });
    expect(await (await get("/api/public/delivery?order_id=unknown")).json()).toEqual({ gating: true, files: [], appUrl: null });
    expect(await (await get("/api/public/delivery")).json()).toEqual({ gating: true, files: [], appUrl: null });
  });
});
