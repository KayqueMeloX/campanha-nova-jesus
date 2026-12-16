import { createFileRoute } from "@tanstack/react-router";
import { EBOOK_BUCKET, gatingSecret, isEbookFile, readGatingEnv, verifyDownload } from "@/lib/delivery-gating";

const to = (path: string, request: Request) => Response.redirect(new URL(path, request.url).toString(), 302);

/** Guide downloads. Gating off: forwards to the public file. Gating on: a valid 7-day signature is required. */
export const Route = createFileRoute("/api/public/download")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const params = new URL(request.url).searchParams;
        const file = params.get("f") ?? "";
        if (!isEbookFile(file)) return new Response("Not found", { status: 404 });
        const secret = gatingSecret(readGatingEnv());
        if (!secret) return to(`/media/ebooks/${file}`, request);
        if (!(await verifyDownload({ file, exp: params.get("exp"), sig: params.get("sig") }, secret))) return to("/support", request);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from(EBOOK_BUCKET).download(file);
        if (error || !data) {
          console.error("[delivery] guide missing from private storage", file);
          return new Response("Not found", { status: 404 });
        }
        return new Response(data, {
          headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "private, no-store" },
        });
      },
    },
  },
});
