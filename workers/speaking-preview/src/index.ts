/**
 * Isolated static HTTPS preview Worker for LearnMalayLah Speaking Integration.
 *
 * - Serves the latest LearnMalayLah PWA + restricted-beta speaking lessons preview.
 * - Proxies `/__/auth/*` to `learnmalaylah-85c6b.firebaseapp.com` so iPhone Safari
 *   Google Sign-In works seamlessly without third-party cookie issues.
 * - Sets `X-Robots-Tag: noindex, nofollow, noarchive` so the private preview is never indexed.
 * - Sets `Cache-Control: no-cache, no-store, must-revalidate` on `/sw.js`, `/registerSW.js`,
 *   `/index.html`, and `/` so phones never stay stuck on stale PWA caches.
 */

interface PreviewEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const FIREBASE_AUTH_HOST = "https://learnmalaylah-85c6b.firebaseapp.com";

export default {
  async fetch(request: Request, env: PreviewEnv): Promise<Response> {
    const url = new URL(request.url);

    // Same-origin Firebase Auth proxy for Safari Google Sign-In
    if (url.pathname.startsWith("/__/auth/")) {
      const target = `${FIREBASE_AUTH_HOST}${url.pathname}${url.search}`;
      return fetch(target, {
        method: request.method,
        headers: request.headers,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
        redirect: "manual",
      });
    }

    const res = await env.ASSETS.fetch(request);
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
