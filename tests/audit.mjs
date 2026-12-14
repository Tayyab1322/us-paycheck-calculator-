// Pre-launch audit of dist/ against the 19-fix checklist (the parts that can be checked from files).
// Same checklist as CalcTakeoff's tests/audit.py. Run after `node src/build.mjs`.
import fs from 'node:fs'; import path from 'node:path';
const D = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'dist');
const pages = {};
for (const f of fs.readdirSync(D, { recursive: true })) if (f.endsWith('.html')) pages[f] = fs.readFileSync(path.join(D, f), 'utf8');
const all = Object.values(pages), res = [];
const chk = (n, name, ok, note = '') => res.push([n, name, ok, note]);
const read = (f) => fs.readFileSync(path.join(D, f), 'utf8');
chk(1, 'sitemap.xml + robots.txt', fs.existsSync(path.join(D, 'sitemap.xml')) && read('robots.txt').includes('Sitemap:'), `${(read('sitemap.xml').match(/<url>/g) || []).length} URLs in sitemap`);
chk(2, 'privacy policy page', 'privacy-policy/index.html' in pages);
chk(3, 'terms page', 'terms/index.html' in pages);
chk(4, 'cookie consent banner on every page', all.every((h) => h.includes('id="cookie"')));
const js = fs.readdirSync(path.join(D, 'js')).filter((f) => f.endsWith('.js')).map((f) => read('js/' + f)).join('');
const secretRe = /(sk_live|secret|api[_-]?key|token)\s*[:=]\s*['"][^'"]{8,}/i;
const secrets = Object.keys(pages).filter((p) => secretRe.test(pages[p]));
chk(5, 'no secrets in front-end files', !secrets.length && !secretRe.test(js), secrets.join(', '));
chk(6, 'Open Graph image + tags', fs.existsSync(path.join(D, 'og-image.png')) && all.every((h) => h.includes('og:image')));
chk(7, 'HTTPS: HSTS header + upgrade-insecure-requests; no http:// links', read('_headers').includes('Strict-Transport-Security') && read('_headers').includes('upgrade-insecure-requests') && !all.some((h) => /(src|href)="http:\/\//.test(h)));
chk(8, 'mobile viewport meta', all.every((h) => h.includes('name="viewport"')), 'layout checked at 375px in tests/e2e.mjs');
const count = (arr) => arr.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {});
const titles = count(all.map((h) => h.match(/<title>(.*?)<\/title>/)[1])), descs = count(all.map((h) => h.match(/name="description" content="(.*?)"/)[1]));
chk(9, 'unique title + meta description', Math.max(...Object.values(titles)) === 1 && Math.max(...Object.values(descs)) === 1, `${Object.keys(titles).length} titles, ${Object.keys(descs).length} descriptions`);
chk(10, 'custom 404 page', '404.html' in pages && pages['404.html'].includes('noindex'));
const noalt = all.reduce((a, h) => a + (h.match(/<img\b(?![^>]*\balt=)/g) || []).length, 0);
const svgBad = all.reduce((a, h) => a + (h.match(/<svg\b(?![^>]*(aria-label|aria-hidden))/g) || []).length, 0);
chk(11, 'image alt text / labelled SVGs', !noalt && !svgBad, `${noalt} <img> without alt, ${svgBad} unlabelled svg`);
const raster = fs.readdirSync(D, { recursive: true }).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f));
const heavy = raster.filter((f) => fs.statSync(path.join(D, f)).size > 150000);
const noSize = all.reduce((a, h) => a + (h.match(/<img\b(?![^>]*\bwidth=)/g) || []).length, 0);
chk(12, 'compressed images, sized <img>', !heavy.length && !noSize, `${raster.length} raster files, all <150 KB ${heavy.join(' ')}`);
// #14 contrast: every text colour token against every surface, light and dark (WCAG AA 4.5:1)
const css = read('css/site.css');
const themes = [css.match(/:root \{([\s\S]*?)\n\}/)[1], css.match(/prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\n  \}/)[1]];
const lum = (hex) => { const c = hex.match(/\w\w/g).map((x) => parseInt(x, 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const low = [];
themes.forEach((t, i) => { const v = (n) => t.match(new RegExp('--' + n + ':\\s*(#[0-9a-f]{6})', 'i'))[1];
  for (const fg of ['ink', 'ink-2', 'ink-3', 'brand', 'accent']) for (const bg of ['bg', 'surface', 'surface-2']) { const r = ratio(v(fg), v(bg)); if (r < 4.5) low.push(`${i ? 'dark' : 'light'} ${fg}/${bg} ${r.toFixed(2)}`); }
  const r = ratio(v('brand-ink'), v('brand')); if (r < 4.5) low.push(`${i ? 'dark' : 'light'} button ${r.toFixed(2)}`); });
chk(14, 'text contrast >= 4.5:1 (all text tokens on all surfaces, light + dark)', !low.length, low.join('; '));
chk(15, 'favicon (ico + svg + apple-touch)', ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png'].every((f) => fs.existsSync(path.join(D, f))));
const contact = pages[path.join('contact', 'index.html')], api = fs.readFileSync(path.join(D, '..', 'functions/api/contact.js'), 'utf8');
chk(17, 'contact form: client + server validation', contact.includes('required') && api.includes('errors.push'));
chk(18, 'spam protection: honeypot + time check + rate limit + Turnstile support', contact.includes('name="website"') && api.includes('TURNSTILE_SECRET') && api.includes('elapsed') && api.includes('CONTACT_LIMITER'));
const h1 = Object.keys(pages).filter((p) => (pages[p].match(/<h1/g) || []).length !== 1);
chk(0, 'exactly one H1 per page', !h1.length, h1.join(', '));
chk(0, 'canonical tag on every page', all.every((h) => h.includes('rel="canonical"')));
chk(0, 'no inline <script> code (strict CSP)', all.every((h) => !/<script(?![^>]*(src=|type="application\/ld\+json"))[^>]*>/.test(h)));
const ldBad = []; for (const [p, h] of Object.entries(pages)) for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) { try { JSON.parse(m[1]); } catch { ldBad.push(p); } }
chk(0, 'structured data parses (JSON-LD)', !ldBad.length, ldBad.join(', '));
chk(0, 'reviewer + updated date + sources on every indexable page', Object.entries(pages).filter(([p]) => p !== '404.html').every(([, h]) => h.includes('Reviewed by') && /Updated <time datetime="\d{4}-\d\d-\d\d">/.test(h) && h.includes('/methodology/')));
chk(0, 'llms.txt present', fs.existsSync(path.join(D, 'llms.txt')));
let bad = 0;
for (const [n, name, ok, note] of res) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n ? '#' + n : '  '} ${name}${note ? '  (' + note + ')' : ''}`); bad += !ok; }
console.log('\nChecked by tests/e2e.mjs: #8 phone layout, #16 broken links, console errors. After deploy: #13 PageSpeed, #19 analytics (Cloudflare Web Analytics), #7 Always Use HTTPS toggle.');
process.exit(bad ? 1 : 0);
