import { createFileRoute } from "@tanstack/react-router";

/**
 * Whop Apple Pay / Google Pay domain association.
 * Must stay the exact 228-byte ASCII body in
 * public/.well-known/apple-developer-merchantid-domain-association.
 * The file router ignores directories that start with ".", so this path is
 * escaped as [.]well-known. Static hosting may also skip an extensionless
 * dotfile and fall through to the app shell; this handler returns the bytes.
 */
const APPLE_DEVELOPER_MERCHANT_ID_DOMAIN_ASSOCIATION =
  "7b2276657273696f6e223a312c227073704964223a2236343641384242363234393134464232453835354239443531364642353530333338314132444446383545414643463630323336443830413044434235334632222c22637265617465644f6e223a313736303636343737373433327d";

export const Route = createFileRoute("/.well-known/apple-developer-merchantid-domain-association")({
  server: {
    handlers: {
      GET: async () =>
        new Response(APPLE_DEVELOPER_MERCHANT_ID_DOMAIN_ASSOCIATION, {
          status: 200,
          headers: { "content-type": "text/plain; charset=utf-8" },
        }),
    },
  },
});
