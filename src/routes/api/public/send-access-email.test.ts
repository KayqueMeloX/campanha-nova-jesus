import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearAccessEmailSends } from "@/lib/access-email";

interface RouteConfig {
  server: { handlers: { POST: (context: { request: Request }) => Promise<Response> } };
}
const state = vi.hoisted(() => ({ config: undefined as RouteConfig | undefined }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: RouteConfig) => { state.config = config; return config; },
}));
import "@/routes/api/public/send-access-email";

const pages = [
  "public/thank-you.html",
  "public/thank-you/index.html",
  "public/obrigado.html",
  "public/obrigado/index.html",
  "public/2/thank-you.html",
  "public/2/obrigado.html",
];

async function post(body: unknown, origin = "https://jesuscristoapp2.lovable.app"): Promise<Response> {
  const handler = state.config?.server.handlers.POST;
  if (!handler) throw new Error("Route handler was not registered");
  return handler({ request: new Request("https://jesuscristoapp2.lovable.app/api/public/send-access-email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify(body),
  }) });
}

describe("send access email", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAccessEmailSends();
    vi.stubEnv("LOVABLE_API_KEY", "test-only-gateway");
    vi.stubEnv("BREVO_API_KEY", "test-only-brevo");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("OK", { status: 201 })));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); clearAccessEmailSends(); });

  it("sends only the two fixed messages through the Brevo gateway", async () => {
    expect((await post({ email: "Buyer@Example.test", tier: "27" })).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
    const calls = vi.mocked(fetch).mock.calls;
    expect(calls[0]?.[0]).toBe("https://connector-gateway.lovable.dev/brevo/smtp/email");
    const headers = calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer test-only-gateway");
    expect(headers["X-Connection-Api-Key"]).toBe("test-only-brevo");
    const first = JSON.parse(String(calls[0]?.[1]?.body)) as { subject: string; to: { email: string }[]; htmlContent: string };
    const second = JSON.parse(String(calls[1]?.[1]?.body)) as { subject: string };
    expect(first.to[0]?.email).toBe("buyer@example.test");
    expect(first.subject).toContain("[Access Granted]");
    expect(first.subject).toContain("Archangel Michael");
    expect(first.htmlContent).toContain("60 Sacred Prayers");
    expect(second.subject).toBe("[Your App Access] Welcome to My Faith Sanctuary - Login Credentials");
    expect(JSON.stringify(calls)).not.toContain(["api", "brevo.com"].join("."));
  });

  it("ignores a repeat for the same address without sending again", async () => {
    expect((await post({ email: "buyer@example.test", tier: "27" })).status).toBe(200);
    expect((await post({ email: "buyer@example.test", tier: "47" })).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("refuses a message the buyer writes, and a missing secret sends nothing", async () => {
    expect((await post({ email: "buyer@example.test", tier: "27", subject: "Hello", htmlContent: "<b>x</b>" })).status).toBe(400);
    expect((await post({ email: "nope", tier: "27" })).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
    vi.stubEnv("BREVO_API_KEY", "");
    expect((await post({ email: "other@example.test", tier: "27" })).status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("leaves no Brevo key in the thank-you pages", () => {
    for (const file of pages) {
      const text = readFileSync(file, "utf8");
      expect(text).not.toContain(["api", "brevo.com"].join("."));
      expect(text).not.toContain(["xkey", "sib"].join(""));
      expect(text).not.toContain(["eGtle", "XNp"].join(""));
      expect(text).toContain('fetch("/api/public/send-access-email"');
      expect(text).toContain("Send to My Email");
    }
  });
});
