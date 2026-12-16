import type { MundpaySale } from "./mundpay";
import { recoveryCheckout, recoveryEmail, recoveryReason } from "./mundpay-recovery";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Called only after the webhook's shared URL secret has been verified. */
export async function closeMundpayRecovery(orderId: string): Promise<void> {
  const { error } = await supabaseAdmin.from("mundpay_recovery_states").upsert({
    order_id: orderId, paid: true, updated_at: new Date().toISOString(),
  }, { onConflict: "order_id" });
  if (error) throw new Error(`Recovery state update failed: ${error.code}`);
}

/** Database lease + Brevo idempotency cover duplicate and concurrent postbacks. */
export async function sendMundpayRecovery(sale: MundpaySale): Promise<void> {
  const reason = recoveryReason(sale.status);
  const checkout = recoveryCheckout(sale);
  if (!reason || !checkout) return;
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const brevoKey = process.env["BREVO_API_KEY"];
  if (!lovableKey || !brevoKey) throw new Error("Recovery email credentials are not configured");
  const claimId = crypto.randomUUID();
  const { data: claimed, error: claimError } = await supabaseAdmin.rpc("claim_mundpay_recovery", {
    p_order_id: sale.orderId, p_claim_id: claimId,
  });
  if (claimError) throw new Error(`Recovery claim failed: ${claimError.code}`);

  // Recheck after claiming: a paid/refund event may have arrived meanwhile.
  const { data: state, error: readError } = await supabaseAdmin.from("mundpay_recovery_states")
    .select("paid,sent_at").eq("order_id", sale.orderId).single();
  if (readError) throw new Error(`Recovery state read failed: ${readError.code}`);
  if (state.paid || state.sent_at) return;
  // Never acknowledge a retry while another request holds an unfinished lease.
  if (!claimed) throw new Error("Recovery dispatch still pending");

  const response = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": brevoKey },
    body: JSON.stringify({ ...recoveryEmail(sale, reason, checkout), headers: { idempotencyKey: `mundpay-recovery-${sale.orderId}` } }),
  });
  if (!response.ok) {
    // Keep the lease on ambiguous failures; Brevo may have accepted the request.
    // Do not log the provider response body: it can contain customer information.
    throw new Error(`Brevo recovery failed [${response.status}]`);
  }
  const { error } = await supabaseAdmin.from("mundpay_recovery_states")
    .update({ sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("order_id", sale.orderId).eq("claim_id", claimId);
  if (error) throw new Error(`Recovery confirmation failed: ${error.code}`);
}