/**
 * Isolated static HTTPS preview Worker for LearnMalayLah Speaking Lab V3.
 *
 * - Serves the latest LearnMalayLah PWA + gated Speaking Lab V3 preview.
 * - Sets `X-Robots-Tag: noindex, nofollow, noarchive` so the private preview is never indexed.
 * - Sets `Cache-Control: no-cache, no-store, must-revalidate` on `/sw.js`, `/registerSW.js`,
 *   `/index.html`, and `/` so phones immediately pick up new PWA builds instead of stale caches.
 */

interface PreviewEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: PreviewEnv): Promise<Response> {
    const res = await env.ASSETS.fetch(request);
    const url = new URL(request.url);
    const headers = new Headers(res.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

    if (
      url.pathname === "/" ||
      url.pathname === "/index.html" ||
      url.pathname === "/sw.js" ||
      url.pathname === "/registerSW.js" ||
      url.pathname === "/manifest.webmanifest"
    ) {
      headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
      headers.set("Pragma", "no-cache");
    }

    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  },
};
