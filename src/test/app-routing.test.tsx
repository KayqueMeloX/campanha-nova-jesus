import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
const PAGES = [
  "/",
  "/offer",
  "/ds",
  "/ds/activation-plan",
  "/ds/activation-offer",
  "/ds/vip-pass",
  "/ds/holy-seals",
  "/ds/order-confirmed",
  "/ds/refund",
  "/terms",
  "/privacy",
  "/refund",
  "/imprint",
  "/support",
] as const;

describe("App routing", () => {
  it("matches a page for every funnel route instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of PAGES) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId, path).not.toBe(rootRouteId);
    }
  });
});
