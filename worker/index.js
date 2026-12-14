// Cloudflare Worker for Take Home Pay Atlas. Static files in dist/ are served directly by Workers static assets;
// this script runs only for page requests and /api/* (see run_worker_first in wrangler.jsonc).
import { handleContact } from '../functions/api/contact.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // one address for search engines: www -> apex (set CANONICAL_HOST once a domain is connected)
    if (env.CANONICAL_HOST && url.hostname === 'www.' + env.CANONICAL_HOST) {
      url.hostname = env.CANONICAL_HOST;
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === '/api/contact') return handleContact(request, env);
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    // keep workers.dev / preview URLs out of search results until the real domain is live
    const res = await env.ASSETS.fetch(request);
    if (url.hostname !== env.CANONICAL_HOST) {
      const out = new Response(res.body, res);
      out.headers.set('X-Robots-Tag', 'noindex');
      return out;
    }
    return res;
  }
};
