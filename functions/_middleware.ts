// Runs before every request on Cloudflare Pages (replaces vercel.json's host redirect).
// synquanta.com (apex) → https://www.synquanta.com, path kept. Static files skip this (public/_routes.json).
//
// It also adds the security headers (CSP, HSTS, frame protection) to every
// response it passes through, which is every page. They live here, not in
// public/_headers, because Pages does not apply _headers to responses that go
// through Functions. The values are in security-headers.json at the repo root;
// scripts/check-csp.mjs checks the CSP's script hashes against the build.
import securityHeaders from '../security-headers.json';

export const onRequest = async ({ request, next }: { request: Request; next: () => Promise<Response> }) => {
  const url = new URL(request.url);
  if (url.hostname === 'synquanta.com') {
    url.hostname = 'www.synquanta.com';
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
  const res = await next();
  const out = new Response(res.body, res);
  for (const [name, value] of Object.entries(securityHeaders)) out.headers.set(name, value);
  return out;
};
