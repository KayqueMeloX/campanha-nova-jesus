// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { readFileSync } from "node:fs";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Connect, Plugin } from "vite";

const ASSOCIATION_PATH = "/.well-known/apple-developer-merchantid-domain-association";

// Vite serves public/ before TanStack. An extensionless file gets an empty
// Content-Type from that static middleware, so answer this one path first.
function applePayDomainAssociationDevPlugin(): Plugin {
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const path = req.url?.split("?")[0];
    if ((req.method !== "GET" && req.method !== "HEAD") || path !== ASSOCIATION_PATH) {
      next();
      return;
    }
    const body = readFileSync(
      new URL(
        "./public/.well-known/apple-developer-merchantid-domain-association",
        import.meta.url,
      ),
    );
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Content-Length", String(body.byteLength));
    if (req.method === "HEAD") res.end();
    else res.end(body);
  };

  return {
    name: "apple-pay-domain-association",
    configureServer(server) {
      return () => {
        server.middlewares.stack.unshift({ route: "", handle: handler });
      };
    },
  };
}

export default defineConfig({
  plugins: [applePayDomainAssociationDevPlugin()],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
