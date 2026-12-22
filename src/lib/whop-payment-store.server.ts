/**
 * Remembers the Whop member and saved payment method from a paid webhook so a
 * later 1-click upsell can charge that card. Rows live in `delivery_orders`
 * under a `whoppm:` / `whopdone:` id, which is not a download order: the PDF
 * name is not a file, so a confirmation lookup cannot turn it into a link.
 * The service-role client is the only reader. A missing database keeps the
 * in-memory copy for this process and never blocks delivery.
 */
import { z } from "zod";

export interface SavedWhopPayment {
  memberId?: string | undefined;
  paymentMethodId?: string | undefined;
  paymentId?: string | undefined;
  membershipId?: string | undefined;
  email?: string | undefined;
}

const savedSchema = z
  .object({
    memberId: z.string().max(80).optional(),
    paymentMethodId: z.string().max(80).optional(),
    paymentId: z.string().max(80).optional(),
    membershipId: z.string().max(80).optional(),
    email: z.string().max(254).optional(),
  })
  .strip();

const memory = new Map<string, SavedWhopPayment>();
const claimed = new Set<string>();

function orderId(prefix: string, value: string): string {
  return `${prefix}${value}`.slice(0, 100);
}

async function emailKey(email: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(email.trim().toLowerCase()),
  );
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 40);
  return orderId("whoppm:em:", hex);
}

async function keysFor(record: SavedWhopPayment): Promise<string[]> {
  const keys: string[] = [];
  if (record.paymentId) keys.push(orderId("whoppm:pay:", record.paymentId));
  if (record.memberId) keys.push(orderId("whoppm:mbr:", record.memberId));
  if (record.membershipId) keys.push(orderId("whoppm:ship:", record.membershipId));
  if (record.email) keys.push(await emailKey(record.email));
  return keys;
}

function remember(record: SavedWhopPayment, keys: readonly string[]): void {
  for (const key of keys) {
    const previous = memory.get(key);
    memory.set(key, { ...previous, ...stripEmpty(record) });
  }
}

function stripEmpty(record: SavedWhopPayment): SavedWhopPayment {
  const parsed = savedSchema.safeParse(record);
  return parsed.success ? parsed.data : {};
}

function usable(record: SavedWhopPayment | null | undefined): record is SavedWhopPayment {
  return Boolean(record?.memberId && record.paymentMethodId);
}

export async function saveWhopPayment(record: SavedWhopPayment): Promise<void> {
  const saved = stripEmpty(record);
  if (!saved.paymentId && !saved.memberId && !saved.paymentMethodId) return;
  const keys = await keysFor(saved);
  remember(saved, keys);
  const items = [{ title: "whop-saved-payment", pdf: "not-a-deliverable", ...saved }];
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await Promise.all(
      keys.map(async (order_id) => {
        const { error } = await supabaseAdmin
          .from("delivery_orders")
          .upsert(
            { order_id, items, updated_at: new Date().toISOString() },
            { onConflict: "order_id" },
          );
        if (error) throw new Error(error.code || "save failed");
      }),
    );
  } catch (error) {
    console.error(
      "[whop] saved payment not stored",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
}

async function readKey(key: string): Promise<SavedWhopPayment | null> {
  const local = memory.get(key);
  if (usable(local)) return local;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("delivery_orders")
      .select("items")
      .eq("order_id", key)
      .maybeSingle();
    if (error || !data) return local ?? null;
    const items = z.array(z.unknown()).safeParse(data.items);
    const first = items.success ? savedSchema.safeParse(items.data[0]) : undefined;
    if (!first?.success) return local ?? null;
    remember(first.data, [key]);
    return memory.get(key) ?? first.data;
  } catch (error) {
    console.error(
      "[whop] saved payment lookup failed",
      error instanceof Error ? error.message : "Unknown failure",
    );
    return local ?? null;
  }
}

export async function findWhopPayment(query: SavedWhopPayment): Promise<SavedWhopPayment | null> {
  const keys = await keysFor(query);
  for (const key of keys) {
    const found = await readKey(key);
    if (usable(found)) return found;
  }
  return null;
}

function claimId(paymentId: string): string {
  return orderId("whopdone:", paymentId);
}

/** First caller for this payment id wins. A duplicate webhook must not send a second email. */
export async function claimWhopFulfillment(paymentId: string): Promise<boolean> {
  const id = claimId(paymentId);
  if (claimed.has(id)) return false;
  claimed.add(id);
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("delivery_orders").insert({
      order_id: id,
      items: [{ title: "whop-fulfilled", pdf: "not-a-deliverable" }],
    });
    if (error?.code === "23505") return false;
  } catch (error) {
    console.error(
      "[whop] fulfillment claim skipped",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
  return true;
}

export async function releaseWhopFulfillment(paymentId: string): Promise<void> {
  const id = claimId(paymentId);
  claimed.delete(id);
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("delivery_orders").delete().eq("order_id", id);
  } catch (error) {
    console.error(
      "[whop] fulfillment claim not released",
      error instanceof Error ? error.message : "Unknown failure",
    );
  }
}
