import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/vendepay-webhook")({
  server: {
    handlers: {
      GET: async () => new Response("OK", { status: 200 }),
      POST: async ({ request }) => {
        const { handleVendePayWebhook } = await import("@/lib/vendepay-fulfillment.server");
        return handleVendePayWebhook(request);
      },
    },
  },
});
