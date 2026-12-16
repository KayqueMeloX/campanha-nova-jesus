import { createFileRoute } from "@tanstack/react-router";
import { sendMetaConversionEvent } from "@/lib/meta-capi";
import { clientIpFromHeaders, isSiteHost, META_EVENT_MAX_BYTES, metaEventSchema, type CheckoutSignals } from "@/lib/meta-signals";

const NO_CONTENT = () => new Response(null, { status: 204 });

/** A browser on another site cannot post here; requests without an Origin (some beacons) are still validated below. */
function originAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return isSiteHost(new URL(origin).hostname) || new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

/**
 * Server copy of the browser's Lead / InitiateCheckout, sent with the same event id so Meta
 * merges both. Always answers 204: tracking must never surface an error to the visitor.
 */
export const Route = createFileRoute("/api/public/meta-event")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          if (!originAllowed(request)) return NO_CONTENT();
          const raw = await request.text();
          if (raw.length === 0 || raw.length > META_EVENT_MAX_BYTES) return NO_CONTENT();
          const parsed = metaEventSchema.safeParse(JSON.parse(raw));
          if (!parsed.success) return NO_CONTENT();
          const event = parsed.data;

          const ip = clientIpFromHeaders(request.headers);
          const userAgent = request.headers.get("user-agent")?.slice(0, 600);
          const signals: CheckoutSignals = {
            ...(event.fbp ? { fbp: event.fbp } : {}),
            ...(event.fbc ? { fbc: event.fbc } : {}),
            ...(ip ? { clientIpAddress: ip } : {}),
            ...(userAgent ? { clientUserAgent: userAgent } : {}),
          };
          const customData: Record<string, unknown> = {
            ...(event.value !== undefined ? { value: event.value, currency: event.currency ?? "USD" } : {}),
            ...(event.content_name ? { content_name: event.content_name } : {}),
          };
          const keys = event.event_name === "InitiateCheckout" ? (event.keys ?? []) : [];
          const results = await Promise.allSettled([
            sendMetaConversionEvent({
              eventName: event.event_name, eventId: event.event_id, userData: signals,
              ...(event.event_source_url ? { eventSourceUrl: event.event_source_url } : {}),
              ...(Object.keys(customData).length ? { customData } : {}),
            }),
            keys.length
              ? import("@/lib/meta-signals.server").then((m) => m.saveCheckoutSignals(keys, signals))
              : Promise.resolve(),
          ]);
          // Names only: the signal values themselves are never logged.
          for (const r of results) if (r.status === "rejected") console.error("[meta-event] step failed", r.reason instanceof Error ? r.reason.message : "Unknown failure");
        } catch {
          // Malformed body or an unexpected failure: nothing to report to the browser.
        }
        return NO_CONTENT();
      },
    },
  },
});
