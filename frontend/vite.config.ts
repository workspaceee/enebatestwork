import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* Dev only: fill index.html with the server-rendered snapshot (Laravel SeoSnapshot) so clients that don't run
   JavaScript (ChatGPT, crawlers, link previews) read real content. In production Laravel injects the same snapshot. */
function seoSnapshot() {
  let origin = "";
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return {
    name: "nemx-seo-snapshot",
    apply: "serve" as const,
    configureServer(server: any) {
      server.middlewares.use((req: any, _res: any, next: any) => {
        const host = req.headers["x-forwarded-host"] || req.headers.host;
        const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0];
        if (host) origin = `${proto}://${String(host).split(",")[0].trim()}`;
        next();
      });
    },
    async transformIndexHtml(html: string, ctx: { originalUrl?: string; path: string }) {
      const path = ctx.originalUrl || ctx.path || "/";
      try {
        const r = await fetch(`http://127.0.0.1:8002/api/v1/seo?path=${encodeURIComponent(path)}&origin=${encodeURIComponent(origin)}`, { signal: AbortSignal.timeout(2500) });
        if (!r.ok) return html;
        const s = await r.json();
        const head = `<title>${esc(s.title)}</title><meta name="description" content="${esc(s.description)}"><link rel="canonical" href="${esc(s.canonical)}">`
          + `<meta property="og:type" content="website"><meta property="og:site_name" content="NemX"><meta property="og:title" content="${esc(s.title)}">`
          + `<meta property="og:description" content="${esc(s.description)}"><meta property="og:url" content="${esc(s.canonical)}">`
          + (s.image ? `<meta property="og:image" content="${esc(s.image)}">` : "") + `<meta name="twitter:card" content="summary_large_image">`
          + (s.jsonld && Object.keys(s.jsonld).length ? `<script type="application/ld+json">${JSON.stringify(s.jsonld).replace(/</g, "\\u003c")}</script>` : "");
        return html.replace(/<title>[\s\S]*?<\/title>/, "").replace(/<meta name="description"[^>]*>/, "").replace("<!--seo-head-->", head).replace("<!--seo-body-->", s.html);
      } catch {
        return html;
      }
    },
  };
}

// Dev: runs on :3000 behind the Emergent ingress (/api -> FastAPI proxy -> Laravel).
// /media is proxied straight to Laravel's public dir. Prod: `vite build` output is served by Laravel (same origin).
export default defineConfig({
  plugins: [react(), seoSnapshot()],
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname, "@tokens": new URL("../eneba-design-tokens/dist", import.meta.url).pathname } },
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    allowedHosts: true,
    hmr: { clientPort: 443, protocol: "wss" },
    fs: { allow: [".."] },
    proxy: {
      "/media": { target: "http://127.0.0.1:8002", changeOrigin: true },
      "/robots.txt": { target: "http://127.0.0.1:8002", changeOrigin: false },
      "/sitemap.xml": { target: "http://127.0.0.1:8002", changeOrigin: false },
      // Preview sandbox: :8001 is the pass-through proxy. Plain local setup: VITE_API_TARGET=http://127.0.0.1:8002 yarn start
      "/api": { target: process.env.VITE_API_TARGET || "http://127.0.0.1:8001", changeOrigin: false },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
} as any);
