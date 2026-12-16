import { createFileRoute } from "@tanstack/react-router";
import { deliveryAccessForOrder } from "@/lib/delivery-access.server";

/** Same order-id params the purchase tracker reads. */
const ORDER_KEYS = ["order_id", "orderId", "transaction_id", "sale_id", "session_id", "tx", "id"] as const;

/** Tells the static Payment Approved pages whether delivery is gated and, for a paid order, its signed links. */
export const Route = createFileRoute("/api/public/delivery")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const params = new URL(request.url).searchParams;
        const orderId = ORDER_KEYS.map((k) => params.get(k)).find((v): v is string => !!v);
        return Response.json(await deliveryAccessForOrder(orderId), { headers: { "Cache-Control": "no-store" } });
      },
    },
  },
});
