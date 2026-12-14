# Take Home Pay Atlas (working name)

Free US paycheck and salary calculators for all 50 states and DC, tax year 2026. A static site built by one
Node script (no dependencies) and hosted on Cloudflare Workers with static assets, the same setup as CalcTakeoff.
Every calculation runs in the visitor's browser; the only server code is the contact form.

## Layout
- `src/engine.js`: the tax engine and all 2026 tax data (federal, FICA, 50 states + DC, payroll taxes, NYC, Maryland counties)
  with sources. The same file runs in the browser (`/js/engine.js`) and in the build.
- `src/content.mjs`: copy for each calculator (titles, how it works, FAQs).
- `src/build.mjs`: builds every page into `dist/` (home, 19 calculators, 51 state pages, methodology, reviewer, legal pages,
  sitemap, robots.txt, llms.txt, `_headers`, manifest).
- `static/`: CSS, JS (`app.js` calculators, `site.js` cookie banner/menu/contact form/micro-interactions), Inter font (SIL OFL), icons, OG image.
- `worker/index.js` + `functions/api/contact.js`: Cloudflare Worker for `/api/contact` (server validation, honeypot, time check,
  rate limit, optional Turnstile, KV storage) and the `noindex` guard until the real domain is connected.
- `tests/`: `engine.test.mjs` (hand-worked tax checks), `audit.mjs` (the 19 pre-launch fixes plus SEO/YMYL checks), `e2e.mjs`
  (every page at 375 px and 1280 px under the production CSP: console errors, overflow, empty results, broken links).
- `tools/make_images.mjs`: regenerates the favicon, app icons and `og-image.png`.

## Build and test
```
node src/build.mjs            # set SITE_URL=https://yourdomain.com once the domain exists
node tests/engine.test.mjs
node tests/audit.mjs
node tests/e2e.mjs            # needs Playwright + Chrome
```
Commit `src/page_dates.json` after building: it keeps each page's "Updated" date tied to real content changes.

## Deploy (Cloudflare Workers, free plan) — not done yet, needs Tayyab's OK
1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → this repo.
2. Build command `node src/build.mjs`, deploy command `npx wrangler deploy`. It goes live on a free `*.workers.dev` address,
   which sends `X-Robots-Tag: noindex` so Google doesn't index the preview.
3. When a domain is bought: set `CANONICAL_HOST` in `wrangler.jsonc`, add the `routes`, set `SITE_URL` as a build variable,
   and turn on Always Use HTTPS + Web Analytics (free) in the zone.
4. Contact form: create a free KV namespace and add it as `CONTACT_KV`; optionally add Turnstile (`TURNSTILE_SECRET` as a secret,
   site key in `src/build.mjs`).

## Yearly update (every January)
Update `FED` and the state table in `src/engine.js` from the new IRS Rev. Proc., Pub. 15-T, SSA wage base and the state
revenue departments, update `DATA_CHECKED`, re-run all tests. 2027 federal figures are already published (IR-2026-133,
Rev. Proc. 2026-35; SS wage base $192,300).
