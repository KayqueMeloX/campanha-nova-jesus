import type { MundpaySale } from "./mundpay";
import { productForOffer } from "./mundpay";
import { checkoutLink, FALLBACK_CHECKOUT } from "./checkout-links";
import { OFFER_KITS } from "./offer-kits";
import { SITE_URL } from "./site";

export type RecoveryReason = "refused" | "abandoned";

/** Official Mundpay generic events; pending and canceled are not declines. */
export function recoveryReason(status: string): RecoveryReason | null {
  const normalized = status.trim().toLowerCase().replace(/^order\./, "");
  if (normalized === "refused") return "refused";
  if (normalized === "incomplete" || normalized === "abandoned_cart") return "abandoned";
  return null;
}

export function closesRecovery(status: string): boolean {
  return ["refunded", "chargeback", "canceled", "cancelled"].includes(status);
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => {
  const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return entities[char] ?? "";
});

/** Recover the actual main product, never infer it from a total containing bumps. */
export function recoveryCheckout(sale: MundpaySale): string | null {
  if (sale.currency !== "USD") return null;
  const offer = sale.offers.find((item) => item.type === "principal")
    ?? (sale.offers.length === 1 ? sale.offers[0] : undefined);
  if (!offer) return null;
  const product = productForOffer(offer);
  // An order bump has no checkout of its own to send the buyer back to.
  if (!product || product.kind === "bump") return null;
  const key = product.kind === "upsell" || product.kind === "vip"
    ? product.key
    : product.kind === "tier"
      ? OFFER_KITS.find((kit) => kit.prayers === product.count)?.amt
      : undefined;
  if (!key) return null;
  const destination = checkoutLink(key);
  if (destination === FALLBACK_CHECKOUT) return null;
  const url = new URL(destination);
  for (const [name, value] of Object.entries(sale.tracking)) {
    if (/^utm_(source|campaign|medium|content|term)$/.test(name) || ["fbclid", "src", "sck", "xcod", "client_reference_id"].includes(name)) {
      url.searchParams.set(name, value);
    }
  }
  return url.toString();
}

export function recoveryEmail(sale: MundpaySale, reason: RecoveryReason, checkout: string) {
  const subject = reason === "refused" ? "Your payment was not completed — My Faith Sanctuary" : "Help completing your order — My Faith Sanctuary";
  const explanation = reason === "refused"
    ? "Mundpay reported that your payment was not approved or expired. We cannot determine the reason from this notice."
    : "Your checkout was left incomplete. If you still want to complete your order, you can return using the link below.";
  const advice = "If you saw a card-decline message, check your card details and contact your bank using its official app or the number on your card. Only approve a request you recognize. You may also try another payment method offered at checkout.";
  const textContent = `Hello ${sale.name},\n\n${explanation}\n\n${advice}\n\nReturn to checkout: ${checkout}\n\nIf you already completed your purchase or no longer want it, ignore this email. This message does not charge your card. Never send us your card details or verification codes.\n\nNeed help? ${SITE_URL}/support`;
  return {
    sender: { name: "My Faith Sanctuary Support", email: "support.fakko.solutions@gmail.com" },
    to: [{ email: sale.email, name: sale.name }], subject, textContent,
    htmlContent: `<div style="font-family:Georgia,serif;max-width:580px;margin:auto;padding:28px"><h2>Hello ${escapeHtml(sale.name)},</h2><p>${explanation}</p><p>${advice}</p><p><a href="${escapeHtml(checkout)}">Return to checkout</a></p><p>If you already completed your purchase or no longer want it, ignore this email. This message does not charge your card.</p><p>Never send us your card details or verification codes.</p><p><a href="${SITE_URL}/support">Contact support</a></p></div>`,
  };
}