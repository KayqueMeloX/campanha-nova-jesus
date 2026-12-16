import type { CheckoutSignals } from "./meta-signals";

const DAY_MS = 86_400_000;
const KEEP_DAYS = 14;
const MATCH_DAYS = 7;

/** Saves the checkout's browser signals under each lookup key and drops rows past retention. */
export async function saveCheckoutSignals(keys: readonly string[], signals: CheckoutSignals, now = Date.now()): Promise<void> {
  if (keys.length === 0) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const row = {
    fbp: signals.fbp ?? null, fbc: signals.fbc ?? null,
    client_ip: signals.clientIpAddress ?? null, user_agent: signals.clientUserAgent ?? null,
  };
  const { error } = await supabaseAdmin.from("meta_checkout_signals").insert(keys.map((lookup_key) => ({ lookup_key, ...row })));
  if (error) throw new Error(`Checkout signal save failed: ${error.code}`);
  const cutoff = new Date(now - KEEP_DAYS * DAY_MS).toISOString();
  const { error: cleanupError } = await supabaseAdmin.from("meta_checkout_signals").delete().lt("created_at", cutoff);
  if (cleanupError) console.error("[meta-event] cleanup failed", cleanupError.code);
}

/** Newest saved signals for any of the keys, or null. Never throws: a sale is sent without them. */
export async function findCheckoutSignals(keys: readonly string[], now = Date.now()): Promise<CheckoutSignals | null> {
  if (keys.length === 0) return null;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("meta_checkout_signals")
      .select("fbp, fbc, client_ip, user_agent")
      .in("lookup_key", [...keys])
      .gte("created_at", new Date(now - MATCH_DAYS * DAY_MS).toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    const out: CheckoutSignals = {};
    if (data.fbp) out.fbp = data.fbp;
    if (data.fbc) out.fbc = data.fbc;
    if (data.client_ip) out.clientIpAddress = data.client_ip;
    if (data.user_agent) out.clientUserAgent = data.user_agent;
    return out;
  } catch (error) {
    console.error("[mundpay] checkout signal lookup failed", error instanceof Error ? error.message : "Unknown failure");
    return null;
  }
}
