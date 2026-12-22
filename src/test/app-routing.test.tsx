import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it.each(["27", "47", "77", "100"])("matches the dedicated $%s checkout", (tier) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(`/checkout/${tier}`).at(-1)?.routeId).toBe("/checkout_/$tier");
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).toBe("/");
  });

  it.each(["/?utm_source=whop&ref=123", "/?fbclid=click-123", "/?unknown=value"])(
    "keeps parameterized root visits on the White Page: %s",
    (path) => {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
      const pathname = new URL(path, "https://example.test").pathname;
      expect(router.matchRoutes(pathname).at(-1)?.routeId).toBe("/");
    },
  );

  it("keeps the quiz on /quiz", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/quiz").at(-1)?.routeId).toBe("/quiz");
    expect(router.matchRoutes(new URL("/quiz?utm_source=whop", "https://example.test").pathname).at(-1)?.routeId).toBe("/quiz");
  });

  it.each(["/psalm-91-audios", "/family-blessing-audios"])("matches the buyer audio page %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(path);
  });

  it("matches the VIP Blessing Sanctuary offer", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/vip-blessing").at(-1)?.routeId).toBe("/vip-blessing");
  });
});
