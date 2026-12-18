import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/whop-upsell")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleWhopUpsellRequest } = await import("@/lib/whop-upsell.server");
        return handleWhopUpsellRequest(request);
      },
    },
  },
});
