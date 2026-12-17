import { cleanedTracking, hasPendingUtms, mergeTracking } from "./mundpay-pending-tracking";

const DAY_MS = 86_400_000;
const MATCH_DAYS = 7;

function asTracking(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "string") out[key] = item;
  }
  return out;
}

/**
 * Remembers the ad click on a non-paid order.
 * A later payload never replaces a stored value with an empty one.
 */
export async function savePendingTracking(email: string, orderId: string, tracking: Record<string, string>): Promise<void> {
  const incoming = cleanedTracking(tracking);
  if (!email || !hasPendingUtms(incoming)) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error: readError } = await supabaseAdmin.from("mundpay_pending_tracking")
    .select("tracking").eq("email", email).maybeSingle();
  if (readError) throw new Error(`Pending tracking read failed: ${readError.code}`);
  const merged = cleanedTracking(mergeTracking(incoming, asTracking(data?.tracking)));
  const { error } = await supabaseAdmin.from("mundpay_pending_tracking").upsert({
    email, order_id: orderId, tracking: merged, created_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Pending tracking save failed: ${error.code}`);
}

/** Tracking stored for this email within the last 7 days, or null. */
export async function loadPendingTracking(email: string, now = Date.now()): Promise<Record<string, string> | null> {
  if (!email) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("mundpay_pending_tracking")
    .select("tracking, created_at")
    .eq("email", email)
    .gte("created_at", new Date(now - MATCH_DAYS * DAY_MS).toISOString())
    .maybeSingle();
  if (error || !data) return null;
  const stored = cleanedTracking(asTracking(data.tracking));
  return hasPendingUtms(stored) ? stored : null;
}
