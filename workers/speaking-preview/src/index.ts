/**
 * Isolated static HTTPS preview Worker for LearnMalayLah Speaking Lab V3.
 *
 * Serves the static PWA preview bundle with `X-Robots-Tag: noindex, nofollow`
 * so the private beta preview is never indexed by search engines.
 * Online speech inference is strictly gated by Firebase Auth + Beta Allowlist
 * on `learnmalaylah-speaking-lab-api`.
 */

interface PreviewEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: PreviewEnv): Promise<Response> {
    const res = await env.ASSETS.fetch(request);
    const headers = new Headers(res.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  },
};
