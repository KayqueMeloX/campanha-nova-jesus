import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/whop-webhook")({
  server: {
    handlers: {
      GET: async () => new Response("OK", { status: 200 }),
      POST: async ({ request }) => {
        const { handleWhopWebhook } = await import("@/lib/whop-fulfillment.server");
        return handleWhopWebhook(request);
      },
    },
  },
});
