import { z } from "zod";
import { gatingSecret, isEbookFile, memberToken, readGatingEnv, signedDownloadPath } from "./delivery-gating";

export interface DeliveryAccessFile { title: string; url: string }
/** What a confirmation page may show. gating=false means "behave exactly as before". */
export interface DeliveryAccess { gating: boolean; files: DeliveryAccessFile[]; appUrl: string | null }

const itemsSchema = z.array(z.object({ title: z.string().max(300), pdf: z.string().max(140) })).max(40);
const OPEN: DeliveryAccess = { gating: false, files: [], appUrl: null };
const LOCKED: DeliveryAccess = { gating: true, files: [], appUrl: null };

/** Signed links for a paid order. Never throws: with gating on, any failure shows no links. */
export async function deliveryAccessForOrder(orderId: string | undefined): Promise<DeliveryAccess> {
  const secret = gatingSecret(readGatingEnv());
  if (!secret) return OPEN;
  const id = (orderId ?? "").trim();
  if (!id || id.length > 100) return LOCKED;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("delivery_orders").select("items").eq("order_id", id).maybeSingle();
    if (error || !data) return LOCKED;
    const items = itemsSchema.safeParse(data.items);
    if (!items.success) return LOCKED;
    const files = await Promise.all(items.data.filter((i) => isEbookFile(i.pdf)).map(async (i) => ({ title: i.title, url: await signedDownloadPath(i.pdf, secret) })));
    return { gating: true, files, appUrl: `/faith-app?mt=${await memberToken(secret)}&delivery=1` };
  } catch (error) {
    console.error("[delivery] order lookup failed", error instanceof Error ? error.message : "Unknown failure");
    return LOCKED;
  }
}

function deliveryItems(items: readonly { title: string; pdf: string }[]) {
  return items.map((i) => ({ title: i.title, pdf: i.pdf }));
}

/** Remembers what a paid order delivers, so its confirmation page can ask for signed links. */
export async function recordDeliveryOrder(orderId: string, items: readonly { title: string; pdf: string }[]): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("delivery_orders").upsert({
    order_id: orderId, items: deliveryItems(items), updated_at: new Date().toISOString(),
  }, { onConflict: "order_id" });
  if (error) throw new Error(`Delivery order save failed: ${error.code}`);
}

/**
 * Claims the paid delivery email for this order id. `delivery_orders.order_id` is the
 * primary key, so a duplicate Mundpay postback loses the insert and must not email again.
 * Returns true when this request owns the send. Throws when the store is unavailable.
 */
export async function claimPaidDelivery(orderId: string, items: readonly { title: string; pdf: string }[]): Promise<boolean> {
  const id = orderId.trim();
  if (!id || id.length > 100) return true;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("delivery_orders").insert({
    order_id: id, items: deliveryItems(items),
  }).select("order_id").maybeSingle();
  if (!error && data) return true;
  if (error?.code === "23505") return false;
  throw new Error(`Delivery claim failed: ${error?.code ?? "no-row"}`);
}

/** Drops a failed claim so a later paid postback can retry the delivery email. */
export async function releasePaidDelivery(orderId: string): Promise<void> {
  const id = orderId.trim();
  if (!id || id.length > 100) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("delivery_orders").delete().eq("order_id", id);
  if (error) throw new Error(`Delivery claim release failed: ${error.code}`);
}
