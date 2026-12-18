import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

interface RouteConfig {
  server: { handlers: { GET: () => Response | Promise<Response> } };
}

const state = vi.hoisted(() => ({ config: undefined as RouteConfig | undefined }));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: RouteConfig) => {
    state.config = config;
    return config;
  },
}));

import "@/routes/[.]well-known/apple-developer-merchantid-domain-association";

const FILE = "public/.well-known/apple-developer-merchantid-domain-association";
const HEADERS = "public/_headers";

describe("Apple Pay domain association", () => {
  it("serves the exact 228-byte public file as text/plain", async () => {
    const file = readFileSync(FILE);
    const handler = state.config?.server.handlers.GET;
    if (!handler) throw new Error("Route handler was not registered");
    const response = await handler();
    const body = Buffer.from(await response.arrayBuffer());

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(file.byteLength).toBe(228);
    expect(body.byteLength).toBe(228);
    expect(body.equals(file)).toBe(true);
    expect(body.toString("ascii")).toBe(
      "7b2276657273696f6e223a312c227073704964223a2236343641384242363234393134464232453835354239443531364642353530333338314132444446383545414643463630323336443830413044434235334632222c22637265617465644f6e223a313736303636343737373433327d",
    );
  });

  it("pins text/plain for the static asset on Cloudflare", () => {
    const headers = readFileSync(HEADERS, "utf8");
    expect(headers).toContain(
      "/.well-known/apple-developer-merchantid-domain-association\n  Content-Type: text/plain; charset=utf-8\n",
    );
  });
});
