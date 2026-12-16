import { createFileRoute } from "@tanstack/react-router";
import { accessEmailSchema, accessEmails, claimAccessEmailSend, publicOriginForAccessEmail, releaseAccessEmailSend, tierForAccessEmail } from "@/lib/access-email";
import { brevoGatewayConfigured, sendBrevoGatewayEmail } from "@/lib/brevo.server";

const MAX_BYTES = 2048;

/**
 * Buyer-requested copy of the two thank-you emails.
 * The paid webhook sends a different delivery email; this route only sends these fixed messages.
 */
export const Route = createFileRoute("/api/public/send-access-email")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: string;
        try { raw = await request.text(); } catch { return Response.json({ ok: false }, { status: 400 }); }
        if (raw.length === 0 || raw.length > MAX_BYTES) return Response.json({ ok: false }, { status: 400 });
        let body: unknown;
        try { body = JSON.parse(raw); } catch { return Response.json({ ok: false }, { status: 400 }); }
        const parsed = accessEmailSchema.safeParse(body);
        if (!parsed.success) return Response.json({ ok: false }, { status: 400 });
        const tier = tierForAccessEmail(parsed.data.tier);
        if (!tier) return Response.json({ ok: false }, { status: 400 });
        const email = parsed.data.email;
        const name = parsed.data.name?.trim() ? parsed.data.name.trim() : undefined;
        if (!claimAccessEmailSend(email)) return Response.json({ ok: true });
        if (!brevoGatewayConfigured()) {
          releaseAccessEmailSend(email);
          return Response.json({ ok: false }, { status: 503 });
        }
        const messages = accessEmails({ email, ...(name ? { name } : {}), tier, origin: publicOriginForAccessEmail(request.headers.get("origin")) });
        try {
          for (const message of messages) {
            const res = await sendBrevoGatewayEmail(message);
            if (!res.ok) {
              releaseAccessEmailSend(email);
              console.error(`[access-email] Brevo failed [${res.status}]`);
              return Response.json({ ok: false }, { status: 502 });
            }
          }
        } catch (error) {
          releaseAccessEmailSend(email);
          console.error("[access-email] send failed", error instanceof Error ? error.message : "Unknown failure");
          return Response.json({ ok: false }, { status: 503 });
        }
        return Response.json({ ok: true });
      },
    },
  },
});
