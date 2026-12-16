import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { deliveryAccessForOrder } from "./delivery-access.server";

/** Delivery links for the Order Confirmed page; reports gating=false while delivery is public. */
export const getDeliveryAccess = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ orderId: z.string().max(100).optional() }).parse(d))
  .handler(async ({ data }) => deliveryAccessForOrder(data.orderId));
