import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/kashpay-webhook")({
  server: {
    handlers: {
      GET: async () => new Response("OK", { status: 200 }),
      POST: async ({ request }) => {
        const { handleKashPayWebhook } = await import("@/lib/kashpay-fulfillment.server");
        return handleKashPayWebhook(request);
      },
    },
  },
});
