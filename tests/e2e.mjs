// End-to-end checks on dist/: every page at phone and desktop width, with the production CSP header applied.
// Fails on console errors / CSP violations, horizontal overflow, empty calculator results and broken internal links.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'dist');
const csp = fs.readFileSync(path.join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)[1].replace('upgrade-insecure-requests', '');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]); let f = path.join(root, p); if (p.endsWith('/')) f = path.join(f, 'index.html');
  const h = { 'content-security-policy': csp };
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404, { ...h, 'content-type': 'text/html' }); return res.end(fs.readFileSync(path.join(root, '404.html'))); }
  res.writeHead(200, { ...h, 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(8766);
const base = 'http://localhost:8766';
const pages = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => '/' + f.replace(/index\.html$/, ''));
const b = await pw.chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined });
let fail = 0; const links = new Set();
for (const vp of [{ width: 375, height: 800 }, { width: 1280, height: 900 }]) {
  const ctx = await b.newContext({ viewport: vp }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy/.test(m.text())) errs.push(m.text()); });
  for (const u of pages) {
    errs.length = 0;
    await p.goto(base + u, { waitUntil: 'load' });
    await p.waitForTimeout(80);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    if (sw > vp.width + 1) { fail++; console.log(`FAIL overflow ${u} @${vp.width}: ${sw}`); }
    if (errs.length) { fail++; console.log(`FAIL console ${u}: ${errs.join(' | ')}`); }
    (await p.$$eval('a[href]', (as) => as.map((a) => a.href))).filter((h) => h.startsWith(base)).forEach((h) => links.add(h.split('#')[0].split('?')[0]));
    for (const sel of ['[data-o="net"]', '[data-o="big"]', '[data-o="pct"]', '[data-o="best"]', '[data-o="a"]']) {
      const el = await p.$(sel); if (!el) continue;
      const t = (await el.textContent()).trim();
      if (!t || t === '–' || /NaN|undefined|Infinity/.test(t)) { fail++; console.log(`FAIL empty result ${u} ${sel}: "${t}"`); }
    }
    const bodyText = await p.evaluate(() => document.querySelector('main').innerText);
    if (/NaN|undefined|\[object/.test(bodyText)) { fail++; console.log(`FAIL bad text on ${u}`); }
  }
  await ctx.close();
}
// interaction: home calculator reacts to state + salary change
{
  const p = await b.newPage(); await p.goto(base + '/');
  await p.waitForTimeout(700); const before = await p.textContent('[data-o="net"]');
  await p.selectOption('select[name=state]', 'CA'); await p.fill('#f-amount', '120000'); await p.waitForTimeout(700);
  const after = await p.textContent('[data-o="net"]');
  if (before === after) { fail++; console.log('FAIL home calculator did not update'); } else console.log(`     home: TX $60k ${before} -> CA $120k ${after}`);
  const md = await p.isVisible('select[name=county]'); await p.selectOption('select[name=state]', 'MD'); await p.waitForTimeout(100);
  if (md || !(await p.isVisible('select[name=county]'))) { fail++; console.log('FAIL Maryland county box toggle'); }
  await p.close();
}
let broken = 0;
for (const l of links) { const r = await fetch(l); if (r.status !== 200) { broken++; console.log(`FAIL broken link ${l} (${r.status})`); } }
fail += broken;
console.log(`\n${pages.length} pages x 2 widths, ${links.size} internal links checked. ${fail ? fail + ' FAILED' : 'All e2e checks passed'}`);
await b.close(); srv.close(); process.exit(fail ? 1 : 0);
