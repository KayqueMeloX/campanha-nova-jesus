import { createFileRoute } from "@tanstack/react-router";
import { gatingSecret, readGatingEnv, verifyMemberToken } from "@/lib/delivery-gating";

/** Members app access check: always open while gating is off, token-only when it is on. */
export const Route = createFileRoute("/api/public/member-access")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = gatingSecret(readGatingEnv());
        const headers = { "Cache-Control": "no-store" };
        if (!secret) return Response.json({ gating: false, ok: true }, { headers });
        const ok = await verifyMemberToken(new URL(request.url).searchParams.get("t"), secret);
        return Response.json({ gating: true, ok }, { headers });
      },
    },
  },
});
