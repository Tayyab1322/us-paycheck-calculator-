#!/usr/bin/env node
// Static site builder for Take Home Pay Atlas. No dependencies: `node src/build.mjs` writes dist/.
// The same tax engine (src/engine.js) runs here (static tables, worked examples) and in the browser.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import './engine.js';
import { CALCS, STUB_LINES } from './content.mjs';

const E = globalThis.PayEngine;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');

// ------------------------------------------------------------------ site settings (change the domain here once one is bought)
const SITE = (process.env.SITE_URL || 'https://takehomepayatlas.com').replace(/\/$/, '');
const BRAND = 'Take Home Pay Atlas';
const REVIEWER = { name: 'Tayyab Ali', role: 'Former accountant (payroll and salary processing)', path: 'about/tayyab-ali/' };
const TURNSTILE_SITEKEY = ''; // public Turnstile site key (safe in front end); the secret lives only in Cloudflare
const YEAR = E.TAX_YEAR;

// ------------------------------------------------------------------ page dates: a page's "updated" date changes only when its own content changes
const DATES_FILE = path.join(ROOT, 'src', 'page_dates.json');
const OLD_DATES = fs.existsSync(DATES_FILE) ? JSON.parse(fs.readFileSync(DATES_FILE, 'utf8')) : {};
const NEW_DATES = {};
const TODAY = new Date().toISOString().slice(0, 10);
const MOD = '@@MOD@@', MODH = '@@MODH@@';
const PAGES = []; // [path, priority]

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v, d = 0) => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v, d = 2) => (v * 100).toFixed(d).replace(/\.?0+$/, '') + '%';
const human = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const _ver = {};
function asset(p) {
  if (!/\.(css|js)$/.test(p)) return '/' + p;
  if (!_ver[p]) { const f = path.join(OUT, p); _ver[p] = fs.existsSync(f) ? crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8) : ''; }
  return '/' + p + (_ver[p] ? '?v=' + _ver[p] : '');
}

const LOGO = (id) => `<svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10b981"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#${id})"/><path d="M14 44l11-12 8 7 16-19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="49" cy="20" r="5" fill="#fff"/></svg>`;

// ------------------------------------------------------------------ layout
const NAV = [['', 'Paycheck'], ['take-home-pay-calculator/', 'All 50 states'], ['job-offer-comparison-calculator/', 'Compare offers'], ['pay-raise-calculator/', 'Raise check'], ['bonus-tax-calculator/', 'Bonus tax'], ['calculators/', 'All calculators']];

function reviewerPerson() {
  return { '@type': 'Person', '@id': `${SITE}/${REVIEWER.path}#person`, name: REVIEWER.name, jobTitle: 'Former Accountant', url: `${SITE}/${REVIEWER.path}`,
    knowsAbout: ['Payroll', 'Salary processing', 'US federal income tax withholding', 'State income tax'] };
}

function head({ title, desc, p, ld = [], noindex = false }) {
  if (title.length < 30 || title.length > 70) throw new Error(`title length ${title.length}: ${title}`);
  if (desc.length < 110 || desc.length > 165) throw new Error(`description length ${desc.length}: ${desc}`);
  const canon = `${SITE}/${p}`;
  const lds = ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${noindex ? 'noindex' : 'index,follow,max-image-preview:large,max-snippet:-1'}">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${BRAND}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${BRAND}: US paycheck and salary calculators for all 50 states">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b7a55" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0a0e1a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('css/site.css')}">
${lds}
</head>`;
}

function header(p) {
  const links = NAV.map(([href, label]) => `<a href="/${href}"${href === p ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<body>
<a class="skip" href="#main">Skip to content</a>
<div class="paybg" aria-hidden="true"><i class="glow"></i><i class="band"></i><i class="ros r1"></i><i class="ros r2"></i><i class="stub s1"></i><i class="stub s2"></i><i class="stub s3"></i></div>
<header class="site-header"><div class="wrap">
<a class="logo" href="/" aria-label="${BRAND} home">${LOGO('lg1')}<span>TakeHomePay <b>Atlas</b></span></a>
<button class="menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
<nav class="nav" id="nav" aria-label="Main">${links}</nav>
</div></header>`;
}

function footer() {
  const states = ['texas', 'california', 'florida', 'new-york', 'illinois', 'pennsylvania'].map((s) => { const k = E.ABBR.find((a) => E.STATES[a].slug === s); return `<li><a href="/${s}-paycheck-calculator/">${E.STATES[k].n}</a></li>`; }).join('');
  return `<footer class="site-footer"><div class="wrap">
<div class="foot">
<div><a class="logo" href="/">${LOGO('lg2')}<span>TakeHomePay <b>Atlas</b></span></a>
<p>Free US paycheck and salary calculators for all 50 states and DC. ${YEAR} federal and state tax figures, reviewed by ${REVIEWER.name}, former accountant.</p></div>
<div><h2>Tools</h2><ul><li><a href="/">Paycheck calculator</a></li><li><a href="/take-home-pay-calculator/">Take-home by state</a></li><li><a href="/job-offer-comparison-calculator/">Compare job offers</a></li><li><a href="/pay-raise-calculator/">Raise reality check</a></li><li><a href="/bonus-tax-calculator/">Bonus tax</a></li><li><a href="/calculators/">All calculators</a></li></ul></div>
<div><h2>States</h2><ul>${states}<li><a href="/#states">All 50 states + DC</a></li></ul></div>
<div><h2>About</h2><ul><li><a href="/methodology/">Methodology &amp; sources</a></li><li><a href="/about/">About</a></li><li><a href="/${REVIEWER.path}">Reviewer: ${REVIEWER.name}</a></li><li><a href="/guides/pay-stub-explained/">Pay stub explained</a></li><li><a href="/contact/">Contact</a></li><li><a href="/privacy-policy/">Privacy policy</a></li><li><a href="/terms/">Terms &amp; disclaimer</a></li><li><button type="button" class="linkbtn" data-open-cookie>Cookie settings</button></li></ul></div>
</div>
<p class="legal">Estimates only, not tax, legal or financial advice. Results use ${YEAR} federal and state figures checked on ${human(E.DATA_CHECKED)} and assume a ${YEAR} W-4 with no adjustments unless you enter them. Your employer's payroll system and your tax return decide the real numbers. © ${new Date().getFullYear()} ${BRAND}.</p>
</div></footer>
<div class="cookie" id="cookie" role="dialog" aria-modal="false" aria-labelledby="cookie-t" hidden>
<p id="cookie-t"><b>Cookies.</b> We use only what the site needs to work. With your OK we may also load analytics and ads, which set cookies. <a href="/privacy-policy/">Privacy policy</a></p>
<div class="row"><button type="button" class="btn" data-consent="all">Accept all</button><button type="button" class="btn ghost" data-consent="essential">Essential only</button></div>
</div>`;
}

function scripts(calc) {
  return (calc ? `<script src="${asset('js/engine.js')}" defer></script>\n<script src="${asset('js/app.js')}" defer></script>\n` : '') + `<script src="${asset('js/site.js')}" defer></script>\n</body>\n</html>\n`;
}

function crumbs(items) {
  const html = '<nav class="breadcrumb" aria-label="Breadcrumb"><ol>' + items.map(([href, name], i) => i === items.length - 1 ? `<li aria-current="page">${esc(name)}</li>` : `<li><a href="/${href}">${esc(name)}</a></li>`).join('') + '</ol></nav>';
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([href, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}/${href}` })) };
  return [html, ld];
}

// heading with ReactBits-style blur-in words (pure CSS: each word gets --i)
function revealH1(text, shineWords = []) {
  let i = 0;
  return '<h1 class="reveal">' + text.split(' ').map((w) => `<span class="w${shineWords.includes(w) ? ' shine' : ''}" style="--i:${i++}">${esc(w)}</span>`).join(' ') + '</h1>';
}

function trust() {
  return `<div class="trust"><span><span class="dot" aria-hidden="true"></span>Reviewed by <a href="/${REVIEWER.path}">${REVIEWER.name}</a>, former accountant</span><span>Tax year ${YEAR}</span><span>Updated <time datetime="${MOD}">${MODH}</time></span><a href="/methodology/">Sources &amp; method</a></div>`;
}

function faqBlock(faqs) {
  const html = '<h2 id="faq">Frequently asked questions</h2>' + faqs.map(([q, a]) => `<details class="faq" open><summary><h3>${esc(q)}</h3></summary><div><p>${a}</p></div></details>`).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) };
  return [html, ld];
}

function sourcesBlock(extra = []) {
  const list = [...extra, ...E.SOURCES.federal.slice(0, 3)];
  return `<h2 id="sources">Sources</h2><ul class="sources">${list.map(([t, u]) => `<li><a href="${u}" rel="noopener">${esc(t)}</a></li>`).join('')}<li><a href="/methodology/">Full methodology, assumptions and every source</a></li></ul>`;
}

function reviewerBox() {
  return `<div class="box"><h2>Reviewed by</h2><div class="reviewer"><span class="avatar" aria-hidden="true">TA</span><p style="margin:0;font-size:.92rem"><a href="/${REVIEWER.path}"><b>${REVIEWER.name}</b></a><br>Former accountant who handled payroll and salary processing. Checks every formula against IRS and state sources.</p></div></div>`;
}
function sideBox(p) {
  const core = CALCS.filter((c) => c.tag === 'Core tool' && c.slug + '/' !== p).map((c) => `<li><a href="/${c.slug}/">${esc(c.short)}</a></li>`).join('');
  return `<aside class="side" aria-label="Related">${reviewerBox()}<div class="box"><h2>Popular tools</h2><ul>${p ? '<li><a href="/">Paycheck calculator</a></li>' : ''}${core}</ul></div></aside>`;
}

function webPageLD(p, title, desc, about) {
  return { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${SITE}/${p}#webpage`, url: `${SITE}/${p}`, name: title, description: desc, inLanguage: 'en-US',
    isPartOf: { '@id': `${SITE}/#website` }, dateModified: MOD, reviewedBy: reviewerPerson(), lastReviewed: MOD,
    ...(about ? { about } : {}), publisher: { '@id': `${SITE}/#org` } };
}
function appLD(p, name, desc) {
  return { '@context': 'https://schema.org', '@type': 'WebApplication', name, url: `${SITE}/${p}`, description: desc, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, isAccessibleForFree: true, publisher: { '@id': `${SITE}/#org` } };
}

function write(p, html, priority = 0.7, index = true) {
  // the date stamp follows the page's own content (header/footer/asset versions excluded)
  const main = html.split('<main')[1] || html;
  const hash = crypto.createHash('sha1').update(main.split('</main>')[0].replace(/@@MOD@@|@@MODH@@/g, '')).digest('hex').slice(0, 16);
  const old = OLD_DATES[p];
  const date = old && old.hash === hash ? old.date : TODAY;
  NEW_DATES[p] = { hash, date };
  html = html.replaceAll(MOD, date).replaceAll(MODH, human(date));
  const file = p.endsWith('.html') ? path.join(OUT, p) : path.join(OUT, p, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (index) PAGES.push([p, priority]);
}

// ------------------------------------------------------------------ form pieces
const opt = (v, label, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(label)}</option>`;
function num(name, label, { pre, suf, value = '', step = 'any', min = 0, max, hint, full, id, attrs = '' } = {}) {
  const i = id || 'f-' + name + '-' + (num.n = (num.n || 0) + 1);
  return `<div class="field${full ? ' full' : ''}"${attrs}><label for="${i}">${label}</label><div class="inp">${pre ? `<span class="pre">${pre}</span>` : ''}<input type="number" inputmode="decimal" id="${i}" name="${name}" value="${value}" step="${step}" min="${min}"${max != null ? ` max="${max}"` : ''} class="${pre ? 'has-pre' : ''}${suf ? ' has-suf' : ''}">${suf ? `<span class="suf">${suf}</span>` : ''}</div>${hint ? `<small>${hint}</small>` : ''}</div>`;
}
function seg(name, label, options, checked, full = true) {
  return `<fieldset class="field${full ? ' full' : ''}" style="border:0;padding:0;margin:0"><legend class="lab">${label}</legend><div class="seg">${options.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === checked ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
}
function select(name, label, options, value, { full, hint } = {}) {
  const i = 'f-' + name + '-' + (num.n = (num.n || 0) + 1);
  return `<div class="field${full ? ' full' : ''}"><label for="${i}">${label}</label><select id="${i}" name="${name}">${options.map(([v, l]) => opt(v, l, String(v) === String(value))).join('')}</select>${hint ? `<small>${hint}</small>` : ''}</div>`;
}
const stateOpts = () => E.ABBR.map((k) => [k, E.STATES[k].n]);
const periodOpts = [[52, 'Weekly (52)'], [26, 'Every 2 weeks (26)'], [24, 'Twice a month (24)'], [12, 'Monthly (12)'], [1, 'Yearly (1)']];
const STATUS = [['single', 'Single'], ['married', 'Married joint'], ['hoh', 'Head of household']];

function localBoxes(prefix = '', fixed) {
  const s = fixed ? E.STATES[fixed] : null;
  const show = (k) => (fixed ? (s.local === k ? '' : ' hidden') : ' hidden');
  const dl = prefix ? `="${prefix}"` : '';
  const counties = Object.keys(E.MD_COUNTIES).map((c) => [c, `${c} (${pct(E.MD_COUNTIES[c])})`]);
  const id = (n) => 'f-' + prefix + n + '-' + (num.n = (num.n || 0) + 1);
  const i1 = id('nyc'), i2 = id('county'), i3 = id('local');
  return `<div class="field full" data-local${dl} data-kind="nyc"${show('nyc')}><label for="${i1}" style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="${i1}" name="${prefix}nyc" style="width:18px;height:18px"> I live in New York City (adds NYC resident tax)</label></div>
<div class="field full" data-local${dl} data-kind="md"${show('md')}><label for="${i2}">Maryland county or Baltimore City</label><select id="${i2}" name="${prefix}county">${counties.map(([v, l]) => opt(v, l, v === 'Montgomery')).join('')}</select><small>Every Maryland resident pays a county income tax on top of the state rate.</small></div>
<div class="field full" data-local${dl} data-kind="rate"${show('rate')}><label for="${i3}">Local income tax rate (optional)</label><div class="inp"><input type="number" inputmode="decimal" id="${i3}" name="${prefix}local" value="0" step="0.01" min="0" max="10" class="has-suf"><span class="suf">%</span></div><small>${s && s.lh ? esc(s.lh) : ''}</small></div>`;
}

function paycheckForm({ fixedState, hourly } = {}) {
  const amt = hourly ? 25 : 60000;
  return `<form data-calc="paycheck"${fixedState ? ` data-state="${fixedState}"` : ''} novalidate aria-label="Paycheck calculator">
<div class="fields">
${seg('paytype', 'How are you paid?', [['salary', 'Salary'], ['hourly', 'Hourly']], hourly ? 'hourly' : 'salary')}
<div class="field full"><label for="f-amount" data-amount-label>${hourly ? 'Hourly wage' : 'Annual salary'}</label><div class="inp"><span class="pre">$</span><input type="number" inputmode="decimal" id="f-amount" name="amount" value="${amt}" step="any" min="0" class="has-pre"></div></div>
${num('hours', 'Hours per week', { value: 40, attrs: ' data-hourly' + (hourly ? '' : ' hidden') })}
${num('ot', 'Overtime hours / week', { value: 0, hint: 'Paid at 1.5×', attrs: ' data-hourly' + (hourly ? '' : ' hidden') })}
${fixedState ? '' : select('state', 'State', stateOpts(), 'TX', { full: true })}
${seg('status', 'Filing status (W-4)', STATUS, 'single')}
${select('periods', 'Pay frequency', periodOpts, 26, { full: true })}
${localBoxes('', fixedState)}
</div>
<details class="more"><summary>401(k), benefits, dependents and W-4 extras</summary><div class="fields" style="margin-top:12px">
${num('k401', '401(k) / 403(b)', { suf: '%', value: 0, step: '0.5', max: 100, hint: `Pre-tax, % of gross pay (limit $${E.FED.k401Limit.toLocaleString()} a year)` })}
${num('health', 'Pre-tax benefits', { pre: '$', value: 0, hint: 'Per paycheck: health, dental, vision, HSA, FSA' })}
${num('posttax', 'After-tax deductions', { pre: '$', value: 0, hint: 'Per paycheck: Roth 401(k), union dues, etc.' })}
${num('extra', 'Extra federal withholding', { pre: '$', value: 0, hint: 'Per paycheck (W-4 Step 4c)' })}
${num('kids', 'Children under 17', { value: 0, step: 1, hint: `$${E.FED.ctc.toLocaleString()} credit each (W-4 Step 3)` })}
${num('deps', 'Other dependents', { value: 0, step: 1, hint: '$500 credit each' })}
</div></details>
<details class="more"><summary>Tips, overtime, age 65+ and a second job (new 2026 rules)</summary><div class="fields" style="margin-top:12px">
${num('tips', 'Tips per year', { pre: '$', value: 0, hint: 'Reported cash and card tips, added to your pay. Up to $25,000 is tax-free federally (2025–2028).' })}
${num('otprem', 'Overtime premium per year', { pre: '$', value: 0, hint: 'The extra "half" of time-and-a-half. Hourly pay adds this from your overtime hours.' })}
${num('car', 'Car loan interest per year', { pre: '$', value: 0, hint: 'New US-assembled car bought after 2024, up to $10,000 deductible.' })}
${select('age65', 'Age 65 or older', [[0, 'No'], [1, 'Me (or one spouse)'], [2, 'Both spouses']], 0, { hint: 'Adds the $6,000 senior deduction and the extra standard deduction.' })}
${num('otherjob', 'Second job or spouse\'s pay per year', { pre: '$', value: 0, hint: 'Pay from another W-2 job on the same return. Sets your W-4 Step 4(c).', full: true })}
</div></details>
</form>`;
}
const PAY_OUT = `<div class="out" aria-live="polite"><div class="big-lab" data-o="per">Take-home pay</div><div class="big num" data-o="net">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div>
<h2 class="mini">Where every dollar goes</h2><div data-o="breakdown"></div>
<details class="more"><summary>Full pay stub breakdown</summary><div data-o="detail"></div></details>
<h2 class="mini">Your 2026 W-4, filled in</h2><div data-o="w4"></div></div>`;

function widget(c) {
  const out = (extra = '') => `<div class="out" aria-live="polite"><div class="big-lab" data-o="per">${extra}</div><div class="big num" data-o="big">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><p class="note" data-o="verdict"></p></div>`;
  switch (c.widget) {
    case 'paycheck': return `<div class="calc">${paycheckForm({ hourly: c.hourly })}${PAY_OUT}</div>`;
    case 'allstates': {
      const rows = staticAllStates(75000, 'single');
      return `<div class="calc single"><form data-calc="allstates" novalidate aria-label="Take-home pay in every state"><div class="fields">
${num('amount', 'Annual salary', { pre: '$', value: 75000 })}${select('periods', 'Pay frequency', periodOpts, 26)}${seg('status', 'Filing status', STATUS, 'single')}</div></form>
<div class="out" aria-live="polite"><div class="big-lab">Best state take-home per year</div><div class="big num" data-o="best">${money(rows[0].net)}</div><p class="sub" data-o="sub"></p>
<div class="tbl-wrap"><table class="data"><caption data-o="cap">Annual take-home for a single filer earning $75,000, ${YEAR} tax year.</caption><thead><tr>
<th scope="col"><button type="button" data-sort="0">State</button></th><th scope="col" aria-sort="descending"><button type="button" data-sort="1">Take-home / yr</button></th><th scope="col"><button type="button" data-sort="2">Per paycheck</button></th><th scope="col"><button type="button" data-sort="3">State + local tax</button></th><th scope="col"><button type="button" data-sort="4">Total tax rate</button></th></tr></thead>
<tbody data-o="rows">${rows.map((r, i) => `<tr><td>${i + 1}. <a href="/${E.STATES[r.state].slug}-paycheck-calculator/">${esc(r.stateName)}</a></td><td>${money(r.net)}</td><td>${money(r.net / 26)}</td><td>${money(r.stateTax + r.local + r.statePayrollTotal)}</td><td>${(r.effectiveRate * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table></div></div></div>`;
    }
    case 'compare': {
      const side = (p, label, st, amt) => `<fieldset class="fields" style="border:1px solid var(--line);border-radius:12px;padding:12px;margin:0 0 12px"><legend class="lab" style="padding:0 6px">${label}</legend>
${num(p + 'amount', 'Salary', { pre: '$', value: amt })}${select(p + 'state', 'State', stateOpts(), st)}${num(p + 'col', 'Cost of living index', { value: 100, hint: '100 = US average (optional)' })}${localBoxes(p)}</fieldset>`;
      return `<div class="calc"><form data-calc="compare" novalidate aria-label="Compare two job offers">${side('a_', 'Offer A', 'TX', 85000)}${side('b_', 'Offer B', 'CA', 95000)}
<div class="fields">${seg('status', 'Filing status', STATUS, 'single')}${num('k401', '401(k) on both offers', { suf: '%', value: 0, step: '0.5' })}</div></form>
<div class="out" aria-live="polite"><div class="big-lab">Take-home pay, side by side</div><div class="vs"><div data-o="a"></div><div data-o="b"></div></div><p class="sub" data-o="verdict"></p><div data-o="table"></div><div data-o="bars"></div></div></div>`;
    }
    case 'raise': return `<div class="calc"><form data-calc="raise" data-state="TX" novalidate aria-label="Raise reality check"><div class="fields">
${num('amount', 'Current salary', { pre: '$', value: 65000, full: true })}${seg('mode', 'Raise as', [['pct', 'Percent'], ['amt', 'Dollars']], 'pct')}${num('raise', 'Raise', { value: 4, step: 'any', hint: 'Percent or dollars a year' })}${num('inflation', 'Inflation this year', { suf: '%', value: 3, step: '0.1' })}
${select('state', 'State', stateOpts(), 'TX', { full: true })}${seg('status', 'Filing status', STATUS, 'single')}${select('periods', 'Pay frequency', periodOpts, 26, { full: true })}${num('k401', '401(k)', { suf: '%', value: 0, step: '0.5' })}</div></form>
<div class="out" aria-live="polite"><div class="big-lab" data-o="per">More take-home per paycheck</div><div class="big num" data-o="net">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><h2 class="mini">Where the raise goes</h2><div data-o="breakdown"></div></div></div>`;
    case 'increase': return `<div class="calc"><form data-calc="increase" novalidate aria-label="Salary increase"><div class="fields">
${num('old', 'Current salary', { pre: '$', value: 60000, full: true })}${seg('mode', 'I know the…', [['new', 'New salary'], ['pct', 'Percent raise'], ['amt', 'Dollar raise']], 'new')}
<div class="full" data-mode="new">${num('new', 'New salary', { pre: '$', value: 64500 })}</div><div class="full" data-mode="pct" hidden>${num('pct', 'Raise', { suf: '%', value: 5, step: '0.1' })}</div><div class="full" data-mode="amt" hidden>${num('amt', 'Raise per year', { pre: '$', value: 3000 })}</div></div></form>
<div class="out" aria-live="polite"><div class="big-lab">Salary increase</div><div class="big num" data-o="pct">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><p class="note">Gross figures. See <a href="/pay-raise-calculator/">how much of a raise you keep after tax</a>.</p></div></div>`;
    case 'bonus': return `<div class="calc"><form data-calc="bonus" data-state="TX" novalidate aria-label="Bonus tax calculator"><div class="fields">
${num('bonus', 'Bonus amount', { pre: '$', value: 5000 })}${num('amount', 'Yearly salary (without bonus)', { pre: '$', value: 70000 })}${select('state', 'State', stateOpts(), 'TX', { full: true })}${seg('status', 'Filing status', STATUS, 'single')}
${num('k401', '401(k) on bonus', { suf: '%', value: 0, step: '0.5' })}${num('ytd', 'Bonuses already paid this year', { pre: '$', value: 0, hint: 'Only matters above $1 million' })}</div></form>
<div class="out" aria-live="polite"><div class="big-lab" data-o="per">Bonus after withholding</div><div class="big num" data-o="net">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><p class="note" data-o="verdict"></p></div></div>`;
    case 's2h': return `<div class="calc"><form data-calc="s2h" novalidate aria-label="Salary to hourly"><div class="fields">${num('amount', 'Annual salary', { pre: '$', value: 60000, full: true })}${num('hours', 'Hours per week', { value: 40 })}${num('weeks', 'Paid weeks per year', { value: 52 })}</div></form>${out('Hourly rate')}</div>`;
    case 'h2s': return `<div class="calc"><form data-calc="h2s" novalidate aria-label="Hourly to salary"><div class="fields">${num('amount', 'Hourly wage', { pre: '$', value: 25, full: true })}${num('hours', 'Hours per week', { value: 40 })}${num('weeks', 'Weeks per year', { value: 52 })}${num('ot', 'Overtime hours / week', { value: 0, hint: 'At 1.5×' })}</div></form>${out('Annual salary')}</div>`;
    case 'annual': return `<div class="calc"><form data-calc="annual" novalidate aria-label="Annual income"><div class="fields">${num('amount', 'Pay amount', { pre: '$', value: 22, full: true })}
${select('freq', 'Paid', [['hourly', 'Per hour'], ['daily', 'Per day'], ['weekly', 'Per week'], ['biweekly', 'Every 2 weeks'], ['semimonthly', 'Twice a month'], ['monthly', 'Per month'], ['quarterly', 'Per quarter']], 'hourly')}${num('hours', 'Hours per week', { value: 40, attrs: ' data-hourly' })}</div></form>${out('Gross annual income')}</div>`;
    case 'overtime': return `<div class="calc"><form data-calc="overtime" novalidate aria-label="Overtime calculator"><div class="fields">${num('rate', 'Regular hourly rate', { pre: '$', value: 24, full: true })}${num('reg', 'Regular hours / week', { value: 40 })}${num('ot', 'Overtime hours / week', { value: 6 })}
${select('mult', 'Overtime rate', [[1.5, 'Time and a half (1.5×)'], [2, 'Double time (2×)']], 1.5)}${num('weeks', 'Weeks with overtime / year', { value: 50 })}${seg('status', 'Filing status', STATUS.slice(0, 2), 'single')}</div></form>${out('Gross pay this week')}</div>`;
    case 'tah': return `<div class="calc"><form data-calc="tah" novalidate aria-label="Time and a half"><div class="fields">${num('rate', 'Hourly rate', { pre: '$', value: 20 })}${num('ot', 'Overtime hours', { value: 8 })}</div></form>${out('Time-and-a-half rate')}</div>`;
    case 'se': return `<div class="calc"><form data-calc="se" novalidate aria-label="Self-employment tax"><div class="fields">${num('profit', 'Net self-employment profit', { pre: '$', value: 60000, full: true, hint: 'Income minus business expenses (Schedule C line 31)' })}${num('w2', 'W-2 wages this year', { pre: '$', value: 0 })}${seg('status', 'Filing status', STATUS.slice(0, 2), 'single', false)}</div></form>${out('Self-employment tax ' + YEAR)}</div>`;
    case 'pto': return `<div class="calc"><form data-calc="pto" novalidate aria-label="PTO accrual"><div class="fields">${num('days', 'PTO days per year', { value: 15 })}${num('hpd', 'Hours per day', { value: 8 })}${select('periods', 'Pay frequency', periodOpts.slice(0, 4), 26)}${num('hpw', 'Hours worked per week', { value: 40 })}${num('used', 'Days already used', { value: 0 })}${num('rate', 'Hourly pay (optional)', { pre: '$', value: '' })}</div></form>${out('PTO hours per paycheck')}</div>`;
    case 'coast': return `<div class="calc"><form data-calc="coast" novalidate aria-label="Coast FIRE"><div class="fields">${num('age', 'Current age', { value: 30 })}${num('retire', 'Retirement age', { value: 60 })}${num('have', 'Invested today', { pre: '$', value: 120000 })}${num('spend', 'Yearly spending in retirement', { pre: '$', value: 50000, hint: "Today's dollars" })}${num('growth', 'Real return', { suf: '%', value: 5, step: '0.1' })}${num('swr', 'Withdrawal rate', { suf: '%', value: 4, step: '0.1' })}</div></form>${out('Coast FIRE number today')}</div>`;
    case 'fire': return `<div class="calc"><form data-calc="fire" novalidate aria-label="FIRE calculator"><div class="fields">${num('spend', 'Yearly spending', { pre: '$', value: 50000 })}${num('have', 'Invested today', { pre: '$', value: 75000 })}${num('save', 'Saved per year', { pre: '$', value: 30000 })}${num('age', 'Current age', { value: 32 })}${num('growth', 'Real return', { suf: '%', value: 5, step: '0.1' })}${num('swr', 'Withdrawal rate', { suf: '%', value: 4, step: '0.1' })}</div></form>${out('Your FIRE number')}</div>`;
    case 'cd': return `<div class="calc"><form data-calc="cd" novalidate aria-label="CD calculator"><div class="fields">${num('deposit', 'Deposit', { pre: '$', value: 10000, full: true })}${num('apy', 'APY', { suf: '%', value: 4, step: '0.01' })}${num('months', 'Term (months)', { value: 12 })}${num('taxrate', 'Your tax rate on interest', { suf: '%', value: 22, hint: 'Federal + state bracket' })}</div></form>${out('Value at maturity')}</div>`;
    case 'mm': return `<div class="calc"><form data-calc="mm" novalidate aria-label="Money market"><div class="fields">${num('deposit', 'Starting balance', { pre: '$', value: 10000 })}${num('monthly', 'Monthly deposit', { pre: '$', value: 300 })}${num('apy', 'APY', { suf: '%', value: 3.8, step: '0.01' })}${num('years', 'Years', { value: 5 })}</div></form>${out('Balance')}</div>`;
    case 'incometax': return `<div class="calc"><form data-calc="incometax" novalidate aria-label="Income tax and refund calculator"><div class="fields">
${seg('status', 'Filing status', STATUS, 'single')}${select('state', 'State', stateOpts(), 'CA', { full: true })}
${num('wages', 'W-2 wages (box 1)', { pre: '$', value: 80000, hint: 'All jobs, after 401(k)' })}${num('fedw', 'Federal tax withheld (box 2)', { pre: '$', value: 9500 })}
${num('stw', 'State tax withheld (box 17)', { pre: '$', value: 3500 })}${num('kids', 'Children under 17', { value: 0, step: 1 })}</div>
<details class="more"><summary>Other income, deductions and the new 2026 rules</summary><div class="fields" style="margin-top:12px">
${num('other', 'Interest, dividends, other income', { pre: '$', value: 0 })}${num('se', 'Self-employment profit', { pre: '$', value: 0 })}${num('est', 'Estimated tax paid', { pre: '$', value: 0 })}
${num('itemized', 'Itemized deductions', { pre: '$', value: 0, hint: 'Mortgage interest, SALT (up to $40,400), charity. Used only if bigger than the standard deduction.' })}
${num('tips', 'Qualified tips', { pre: '$', value: 0 })}${num('otprem', 'Overtime premium', { pre: '$', value: 0 })}${num('car', 'Car loan interest', { pre: '$', value: 0 })}${select('age65', 'Age 65 or older', [[0, 'No'], [1, 'One of us'], [2, 'Both']], 0)}${num('deps', 'Other dependents', { value: 0, step: 1 })}</div></details></form>
<div class="out" aria-live="polite"><div class="big-lab" data-o="per">Estimated federal refund</div><div class="big num" data-o="big">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><div data-o="table"></div></div></div>`;
    case 'k401': return `<div class="calc"><form data-calc="k401" novalidate aria-label="401(k) calculator"><div class="fields">
${num('amount', 'Annual salary', { pre: '$', value: 70000 })}${num('k401', 'Your contribution', { suf: '%', value: 6, step: '0.5' })}
${select('state', 'State', stateOpts(), 'TX', { full: true })}${seg('status', 'Filing status', STATUS, 'single')}${select('periods', 'Pay frequency', periodOpts.slice(0, 4), 26, { full: true })}
${num('match', 'Employer match', { suf: '%', value: 50, step: '1', hint: 'Of your contribution' })}${num('upto', 'Match up to', { suf: '% of pay', value: 6, step: '0.5' })}
${num('age', 'Your age', { value: 30, step: 1 })}${num('retire', 'Retirement age', { value: 65, step: 1 })}${num('bal', 'Current balance', { pre: '$', value: 10000 })}${num('ret', 'Yearly return', { suf: '%', value: 7, step: '0.1' })}${num('raise', 'Yearly raise', { suf: '%', value: 3, step: '0.1' })}</div></form>
<div class="out" aria-live="polite"><div class="big-lab" data-o="per">Real cost per paycheck</div><div class="big num" data-o="big">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><p class="note" data-o="verdict"></p></div></div>`;
    case 'commission': return `<div class="calc"><form data-calc="commission" novalidate aria-label="Commission calculator"><div class="fields">
${num('sales', 'Sales this period', { pre: '$', value: 120000, full: true })}${seg('mode', 'Commission plan', [['flat', 'Flat rate'], ['tier', 'Tiered']], 'tier')}
<div class="full fields" data-mode="flat" hidden style="padding:0">${num('rate', 'Commission rate', { suf: '%', value: 6, step: '0.1' })}</div>
<div class="full fields" data-mode="tier" style="padding:0">${num('t1', 'Tier 1 up to', { pre: '$', value: 50000 })}${num('r1', 'Tier 1 rate', { suf: '%', value: 5, step: '0.1' })}${num('t2', 'Tier 2 up to', { pre: '$', value: 100000 })}${num('r2', 'Tier 2 rate', { suf: '%', value: 8, step: '0.1' })}${num('r3', 'Rate above tier 2', { suf: '%', value: 10, step: '0.1', full: true })}</div>
${num('amount', 'Base salary per year', { pre: '$', value: 45000 })}${select('state', 'State', stateOpts(), 'TX')}${seg('status', 'Filing status', STATUS, 'single')}</div></form>
<div class="out" aria-live="polite"><div class="big-lab" data-o="per">Commission check after withholding</div><div class="big num" data-o="big">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><p class="note" data-o="verdict"></p></div></div>`;
    case 'budget': {
      const L = [['rent', 'Rent or mortgage', 1400, 'n'], ['util', 'Utilities and phone', 250, 'n'], ['food', 'Groceries', 450, 'n'], ['car', 'Car, gas and transit', 450, 'n'], ['ins', 'Insurance and medical', 200, 'n'], ['debt', 'Minimum debt payments', 150, 'n'],
        ['out', 'Eating out and fun', 350, 'w'], ['subs', 'Subscriptions and shopping', 200, 'w'], ['save', 'Savings and extra debt payments', 400, 's']];
      return `<div class="calc"><form data-calc="budget" novalidate aria-label="Budget calculator"><div class="fields">
${num('amount', 'Annual salary', { pre: '$', value: 60000 })}${select('state', 'State', stateOpts(), 'TX')}${seg('status', 'Filing status', STATUS, 'single')}${num('k401', '401(k)', { suf: '%', value: 0, step: '0.5' })}</div>
<fieldset class="fields" style="border:1px solid var(--line);border-radius:12px;padding:12px;margin:12px 0 0"><legend class="lab" style="padding:0 6px">Monthly spending</legend>${L.map(([n, l, v, g]) => num(n, l, { pre: '$', value: v, attrs: ` data-g="${g}"` })).join('')}</fieldset></form>
<div class="out" aria-live="polite"><div class="big-lab">Left over each month</div><div class="big num" data-o="big">–</div><p class="sub" data-o="sub"></p><div class="tiles" data-o="tiles"></div><div data-o="table"></div></div></div>`;
    }
    case 'marriage': return `<div class="calc"><form data-calc="marriage" novalidate aria-label="Marriage tax calculator"><div class="fields">
${num('a', 'Partner 1 income', { pre: '$', value: 120000 })}${num('b', 'Partner 2 income', { pre: '$', value: 40000 })}${select('state', 'State', stateOpts(), 'CA', { full: true })}${num('kids', 'Children under 17', { value: 0, step: 1, full: true })}</div></form>
<div class="out" aria-live="polite"><div class="big-lab" data-o="per">Marriage bonus</div><div class="big num" data-o="big">–</div><p class="sub" data-o="sub"></p><div data-o="table"></div></div></div>`;
    case 'snowball': {
      const d = [['Store card', 900, 26.9, 35], ['Visa', 4200, 22.9, 110], ['Car loan', 9500, 7.5, 260], ['', '', '', ''], ['', '', '', '']];
      const rows = d.map(([n, b, r, m], i) => { const k = i + 1; return `<fieldset class="fields" style="border:1px solid var(--line);border-radius:12px;padding:10px;margin:0 0 10px;grid-template-columns:1fr 1fr"><legend class="lab" style="padding:0 6px">Debt ${k}</legend>
<div class="field full"><label for="n${k}">Name</label><input type="text" id="n${k}" name="n${k}" value="${n}" maxlength="40"></div>${num('b' + k, 'Balance', { pre: '$', value: b, id: 'b' + k })}${num('r' + k, 'APR', { suf: '%', value: r, step: '0.1', id: 'r' + k })}${num('m' + k, 'Minimum payment', { pre: '$', value: m, id: 'm' + k, full: true })}</fieldset>`; }).join('');
      return `<div class="calc"><form data-calc="snowball" novalidate aria-label="Debt snowball">${rows}<div class="fields">${num('extra', 'Extra per month', { pre: '$', value: 200, full: true })}</div></form>${out('Time to debt-free')}</div>`;
    }
  }
  throw new Error('unknown widget ' + c.widget);
}

// ------------------------------------------------------------------ static data tables (crawlable, GEO-friendly)
function staticAllStates(salary, status) {
  return E.ABBR.map((k) => E.paycheck({ salary, state: k, status, periods: 26, county: 'Montgomery' })).sort((a, b) => b.net - a.net);
}

function exampleFor(c) {
  // worked examples computed with the engine so the text always matches the calculator
  const r = (o) => E.paycheck(Object.assign({ periods: 26, status: 'single' }, o));
  switch (c.widget) {
    case 'allstates': { const rows = staticAllStates(75000, 'single'); const ca = rows.find((x) => x.state === 'CA'), tx = rows.find((x) => x.state === 'TX');
      return `On a $75,000 salary (single, ${YEAR}), take-home is <b>${money(tx.net)}</b> in Texas and <b>${money(ca.net)}</b> in California, a gap of ${money(tx.net - ca.net)} a year. The lowest in the table is ${rows.at(-1).stateName} at ${money(rows.at(-1).net)}.`; }
    case 'compare': { const a = r({ salary: 85000, state: 'TX' }), b = r({ salary: 95000, state: 'CA' });
      return `Offer A pays $85,000 in Texas, offer B $95,000 in California (single filer). Take-home: A <b>${money(a.net)}</b>, B <b>${money(b.net)}</b>. B's $10,000 higher salary is worth only ${money(b.net - a.net)} more a year after California income tax and SDI, before any difference in living costs.`; }
    case 'raise': { const d = E.extraPay({ salary: 65000, state: 'TX', periods: 26 }, 2600);
      return `A 4% raise on $65,000 in Texas is $2,600 a year gross. After the 22% federal bracket and 7.65% FICA you keep <b>${money(d.extraNet)}</b> (${Math.round(d.keepRate * 100)}%), or ${money(d.extraNet / 26, 2)} more per biweekly paycheck.`; }
    case 'bonus': { const b = E.bonus({ salary: 70000, state: 'TX', periods: 26 }, 5000);
      return `A $5,000 bonus for a single Texas worker on $70,000: federal withholding 22% = ${money(b.fedWithheld)}, Social Security and Medicare ${money(b.ss + b.medicare)}, so the check is <b>${money(b.netCheck)}</b>. Their top bracket is also 22%, so the withholding matches the tax actually owed.`; }
    case 'increase': return 'From $60,000 to $64,500: ($64,500 − $60,000) ÷ $60,000 = 0.075, a <b>7.5%</b> increase, worth $375 a month before tax.';
    case 's2h': return '$60,000 ÷ (40 × 52) = <b>$28.85 an hour</b>, $1,153.85 a week and $5,000 a month.';
    case 'h2s': return '$25 × 40 hours × 52 weeks = <b>$52,000 a year</b>, $4,333 a month and $2,000 every two weeks.';
    case 'annual': return '$22 an hour × 40 hours × 52 weeks = <b>$45,760</b> gross annual income.';
    case 'paycheck': { const x = r({ salary: 25 * 40 * 52, state: 'TX' });
      return `$25 an hour for 40 hours a week is ${money(x.gross)} a year. In Texas a single filer paid biweekly takes home <b>${money(x.net / 26, 2)}</b> per check (${money(x.net)} a year) after ${money(x.federal / 26, 2)} federal tax and ${money((x.socialSecurity + x.medicare) / 26, 2)} FICA.`; }
    case 'overtime': return '$24 an hour with 6 overtime hours: 40 × $24 = $960 regular, plus 6 × $36 = $216 overtime, <b>$1,176</b> for the week. The $72 premium part (6 × $12) is what counts toward the federal overtime deduction.';
    case 'tah': return '$20 an hour × 1.5 = <b>$30 an hour</b>; 8 overtime hours pay $240.';
    case 'se': { const s = E.selfEmployment(60000); return `$60,000 net profit × 92.35% = ${money(s.base)} taxable. 12.4% Social Security (${money(s.ss)}) + 2.9% Medicare (${money(s.medicare)}) = <b>${money(s.seTax)}</b> SE tax. Half, ${money(s.deduction)}, is deducted from income.`; }
    case 'pto': return '15 days × 8 hours = 120 PTO hours a year. Paid every 2 weeks: 120 ÷ 26 = <b>4.62 hours</b> per paycheck, or 0.0577 hours per hour worked.';
    case 'coast': return 'Spending $50,000 at a 4% withdrawal rate needs $1,250,000. Thirty years from retirement at a 5% real return, the Coast FIRE number today is $1,250,000 ÷ 1.05<sup>30</sup> = <b>$289,227</b>.';
    case 'fire': return '$50,000 a year ÷ 4% = <b>$1,250,000</b>. Starting from $75,000 and saving $30,000 a year at 5% real, you get there in about 22 years.';
    case 'cd': return '$10,000 in a 12-month CD at 4.00% APY grows to <b>$10,400</b>. At a 22% tax rate, $88 of the interest goes to tax.';
    case 'mm': return '$10,000 plus $300 a month for 5 years at 3.80% APY grows to about <b>$31,800</b>, of which roughly $3,800 is interest.';
    case 'incometax': { const t = E.incomeTax({ wages: 80000, fedWithheld: 9500, state: 'CA', stateWithheld: 3500, status: 'single' });
      return `A single filer in California with $80,000 of W-2 wages: $80,000 − $16,100 standard deduction = $63,900 taxable. Federal tax = 10% × $12,400 + 12% × $38,000 + 22% × $13,500 = <b>${money(t.fedTotal)}</b>. With $9,500 withheld, the federal refund is <b>${money(t.fedRefund)}</b>; California tax is ${money(t.stateTax)}.`; }
    case 'k401': { const a = r({ salary: 70000, state: 'TX' }), b = r({ salary: 70000, state: 'TX', k401Pct: 6 });
      return `Putting 6% of a $70,000 Texas salary ($4,200 a year, ${money(4200 / 26, 2)} per biweekly check) into a traditional 401(k) lowers take-home by only <b>${money((a.net - b.net) / 26, 2)}</b> per paycheck, because it skips ${money(4200 - (a.net - b.net))} of federal income tax. A 50% match up to 6% adds $2,100 a year.`; }
    case 'commission': { const c = 50000 * .05 + 50000 * .08 + 20000 * .10, b = E.bonus({ salary: 45000, state: 'TX', periods: 26 }, c);
      return `$120,000 of sales on a 5% / 8% / 10% tiered plan: 5% × $50,000 + 8% × $50,000 + 10% × $20,000 = <b>${money(c)}</b> commission. Paid as a separate check in Texas, withholding takes 22% federal plus 7.65% FICA, leaving <b>${money(b.netCheck)}</b>.`; }
    case 'budget': { const x = r({ salary: 60000, state: 'TX' }); const m = x.net / 12;
      return `$60,000 in Texas is <b>${money(m)}</b> a month after tax (single). The 50/30/20 rule gives ${money(m * .5)} for needs, ${money(m * .3)} for wants and ${money(m * .2)} for savings and extra debt payments.`; }
    case 'marriage': { const m = E.marriage({ a: 120000, b: 40000, state: 'CA' });
      return `Partners earning $120,000 and $40,000 in California pay ${money(m.single.total)} federal and state income tax as two single filers, and ${money(m.joint.total)} filing jointly: a marriage <b>${m.penalty < 0 ? 'bonus' : 'penalty'} of ${money(Math.abs(m.penalty))}</b> a year.`; }
    case 'snowball': return 'Three debts ($900 at 26.9%, $4,200 at 22.9%, $9,500 at 7.5%) with $200 extra a month: the snowball clears the store card first, then the Visa, then the car loan.';
  }
  return '';
}

// ------------------------------------------------------------------ calculator pages
// "Check our math": the $80,000 example worked line by line, so anyone can verify the federal figure by hand.
function mathBlock() {
  const r = E.paycheck({ salary: 80000, state: 'TX', status: 'single', periods: 26 });
  const b = E.FED.brackets.single, std = E.FED.std.single, taxable = 80000 - std;
  const t1 = b[1][0] * b[0][1], t2 = (b[2][0] - b[1][0]) * b[1][1], t3 = (taxable - b[2][0]) * b[2][1];
  return `<h2>Check our math: $80,000, single, ${YEAR}</h2>
<div class="example"><ol>
<li>Taxable income: $80,000 − ${money(std)} standard deduction = <b>${money(taxable)}</b>.</li>
<li>Federal tax: 10% × ${money(b[1][0])} = ${money(t1)}, plus 12% × ${money(b[2][0] - b[1][0])} = ${money(t2)}, plus 22% × ${money(taxable - b[2][0])} = ${money(t3)}. Total <b>${money(t1 + t2 + t3)}</b>.</li>
<li>Social Security 6.2% = ${money(r.socialSecurity)}; Medicare 1.45% = ${money(r.medicare)}.</li>
<li>Take-home in a no-income-tax state like Texas: <b>${money(r.net)}</b> a year, ${money(r.net / 26, 2)} every two weeks.</li></ol>
<p class="note">Some popular calculators show a much smaller federal figure for the same salary. You can check any of them against the IRS brackets this way.</p></div>`;
}

function calcPage(c) {
  const p = c.slug + '/';
  const [bc, bcLD] = crumbs([['', 'Home'], ['calculators/', 'Calculators'], [p, c.short]]);
  const [faqHTML, faqLD] = faqBlock(c.faqs);
  const ex = exampleFor(c);
  const related = CALCS.filter((x) => x.slug !== c.slug && (x.tag === c.tag || x.tag === 'Core tool')).slice(0, 6);
  const body = `${head({ title: c.title, desc: c.desc, p, ld: [webPageLD(p, c.title, c.desc), appLD(p, c.h1, c.desc), bcLD, faqLD] })}
${header(p)}
<main id="main" class="wrap">
${bc}
<section class="hero">${revealH1(c.h1)}${trust()}
<div class="answer"><div class="k">Quick answer</div><p>${ex}</p></div></section>
${widget(c)}
<div class="grid2"><article class="article fade">
<h2>How this calculator works</h2>${c.how}
${c.slug === 'take-home-pay-calculator' ? mathBlock() : ''}
${ex ? `<h2>Worked example</h2><div class="example"><p>${ex}</p></div>` : ''}
${faqHTML}
<h2>Related calculators</h2><div class="cards">${related.map((x) => `<a class="card" href="/${x.slug}/"><span class="tag">${x.tag}</span><h3>${esc(x.short)}</h3><p>${esc(x.card)}</p></a>`).join('')}</div>
${sourcesBlock()}
</article>${sideBox(p)}</div>
</main>
${footer()}
${scripts(true)}`;
  write(p, body, ['Core tool', 'Paycheck'].includes(c.tag) ? 0.9 : 0.7);
}

// ------------------------------------------------------------------ state pages
function bracketTable(s) {
  if (s.none) return '';
  const row = (br) => br.map(([from, r], i) => { const to = i + 1 < br.length ? br[i + 1][0] : null; return `<tr><td>${money(from)}${to ? ' – ' + money(to) : ' +'}</td><td>${pct(r)}</td></tr>`; }).join('');
  const same = JSON.stringify(s.b.s) === JSON.stringify(s.b.m);
  const t = (br, cap) => `<div class="tbl-wrap"><table class="data"><caption>${cap}</caption><thead><tr><th scope="col">Taxable income</th><th scope="col">Rate</th></tr></thead><tbody>${row(br)}</tbody></table></div>`;
  return same ? t(s.b.s, `${s.n} ${YEAR} income tax brackets (all filers)`) : t(s.b.s, `${s.n} ${YEAR} brackets, single filers`) + t(s.b.m, `${s.n} ${YEAR} brackets, married filing jointly`);
}
function stateFacts(k) {
  const s = E.STATES[k], f = [];
  if (s.none) f.push(`${s.n} has <b>no state income tax on wages</b>.`);
  else if (s.b.s.length === 1 || (s.b.s.length === 2 && s.b.s[0][1] === 0)) f.push(`${s.n} has a <b>flat ${pct(s.b.s.at(-1)[1])} income tax</b>${s.b.s[0][1] === 0 ? ` on taxable income above ${money(s.b.s[1][0])}` : ''}.`);
  else f.push(`${s.n} has a <b>graduated income tax from ${pct(s.b.s.find((b) => b[1] > 0)[1])} to ${pct(s.b.s.at(-1)[1])}</b> (${s.b.s.length} brackets for single filers).`);
  if (s.std) f.push(`Standard deduction: ${money(s.std.s)} single, ${money(s.std.m)} married filing jointly.`);
  if (s.ex) f.push(`Personal exemption: ${money(s.ex.s)} single, ${money(s.ex.m)} joint${s.dep ? `, ${money(s.dep)} per dependent` : ''}.`);
  if (s.exC) f.push(`Personal exemption credit: ${money(s.exC.s)} single, ${money(s.exC.m)} joint${s.depC ? `, ${money(s.depC)} per dependent` : ''}.`);
  if (s.pay) s.pay.forEach(([n, r, cap]) => f.push(`${n}: ${pct(r, 3)} of wages${cap ? ` up to ${money(cap)}` : ', no wage cap'}.`));
  if (s.local === 'nyc') f.push('New York City residents also pay NYC income tax of 3.078% to 3.876%.');
  if (s.local === 'md') f.push('Every Maryland county (and Baltimore City) adds a local income tax of 2.25% to 3.30%.');
  if (s.local === 'rate' && s.lh) f.push(esc(s.lh));
  return f;
}
const STATE_NOTES = {
  AL: 'Alabama lets you deduct federal income tax paid from state taxable income, and its standard deduction shrinks as income rises. Both are built into this calculator.',
  CA: 'California also withholds 1.3% State Disability Insurance (SDI) on all wages with no cap. Bonuses are withheld at a flat 10.23% for state tax.',
  CT: "Connecticut phases out its personal exemption and its 2% bracket as income rises, and adds a 'benefit recapture' amount at higher incomes. This calculator models those. It does not model Connecticut's personal tax credit (1% to 75% for lower incomes).",
  IL: 'Illinois taxes most wages at one flat rate after a personal exemption; there is no standard deduction.',
  MD: 'Maryland combines a graduated state tax with a county tax on the same taxable income. The personal exemption phases out above $100,000 single / $150,000 joint.',
  NJ: 'New Jersey is one of three states that take unemployment insurance from employees, plus temporary disability and family leave insurance.',
  NY: 'New York takes small disability (SDI) and Paid Family Leave deductions. High earners (income above $107,650) also face "tax benefit recapture", which this calculator does not model, so results above that level may be slightly low.',
  OR: 'Oregon lets you subtract part of your federal income tax on the state return (up to a limit that phases out at higher incomes). This calculator does not apply that subtraction, so Oregon results can be slightly high for lower and middle incomes.',
  PA: 'Pennsylvania does not exclude 401(k) contributions from state taxable wages, has no standard deduction, and nearly every municipality adds an earned income tax.',
  WA: 'Washington has no income tax on wages but withholds Paid Family & Medical Leave and the WA Cares long-term care premium (0.58%) from paychecks.',
  TX: 'Texas has no state income tax and no state payroll deductions from employee pay, so take-home is gross pay minus federal income tax, Social Security and Medicare only.',
  FL: 'Florida has no state income tax and no employee payroll deductions, so only federal income tax, Social Security and Medicare come out of a paycheck.',
  OH: 'Ohio exempts the first $26,050 of taxable income and taxes the rest at 2.75% in 2026. Most cities and many school districts add their own income tax.',
  MO: "Missouri also lets you deduct part of your federal income tax; this calculator does not apply that deduction, so Missouri results can be slightly high.",
  UT: "Utah's flat tax is reduced by a taxpayer credit worth 6% of your federal standard deduction, which phases out as income rises. Both are modeled.",
  WI: "Wisconsin's standard deduction slides to zero as income rises; this calculator uses a straight-line version of that phase-out."
};

function statePage(k) {
  const s = E.STATES[k], slug = `${s.slug}-paycheck-calculator/`;
  let title = `${s.n} Paycheck Calculator ${YEAR}: Salary & Take Home Pay`;
  if (title.length > 62) title = `${s.n} Paycheck & Salary Calculator ${YEAR}`;
  if (k === 'NC') title = `NC Paycheck Calculator ${YEAR}: North Carolina Take Home Pay`; // 'nc paycheck calculator' 12.1K vs 2.4K for the full name (Semrush)
  let desc = `Free ${s.n} paycheck and salary calculator for ${YEAR}: take home pay after federal, FICA${s.none ? '' : ' and ' + s.n + ' state'} taxes, salary or hourly. Reviewed by an accountant.`;
  if (desc.length > 160) desc = `Free ${s.n} paycheck and salary calculator for ${YEAR}: take home pay after federal, FICA and state taxes, salary or hourly.`;
  const salaries = [40000, 60000, 75000, 100000, 150000];
  const rows = salaries.map((sal) => E.paycheck({ salary: sal, state: k, status: 'single', periods: 26, county: 'Montgomery' }));
  const r75 = rows[2];
  const facts = stateFacts(k);
  const [bc, bcLD] = crumbs([['', 'Home'], ['take-home-pay-calculator/', 'States'], [slug, `${s.n} paycheck calculator`]]);
  const rank = staticAllStates(75000, 'single').findIndex((x) => x.state === k) + 1;
  const faqs = [
    [`Does ${s.n} have a state income tax?`, s.none ? `No. ${s.n} does not tax wages${k === 'NH' ? ' (its tax on interest and dividends ended in 2025)' : ''}${k === 'WA' ? '; it does tax some capital gains' : ''}.${s.pay ? ' It does take ' + s.pay.map((p) => p[0]).join(' and ') + ' from paychecks.' : ''}` : facts[0].replace(/<[^>]+>/g, '') + ' ' + (facts[1] || '')],
    [`How much is $75,000 a year after taxes in ${s.n}?`, `A single filer earning $75,000 in ${s.n} takes home about <b>${money(r75.net)}</b> a year in ${YEAR}, or ${money(r75.net / 26, 2)} per biweekly paycheck. That is after ${money(r75.federal)} federal income tax, ${money(r75.socialSecurity + r75.medicare)} Social Security and Medicare${r75.stateTax + r75.statePayrollTotal + r75.local ? ` and ${money(r75.stateTax + r75.statePayrollTotal + r75.local)} ${s.n} tax` : ''}. ${s.n} ranks #${rank} of 51 for take-home pay at this salary.`],
    [`What taxes come out of a paycheck in ${s.n}?`, `Federal income tax, Social Security (6.2% up to $184,500), Medicare (1.45%, plus 0.9% above $200,000)${s.none ? '' : `, ${s.n} income tax`}${s.pay ? ', ' + s.pay.map((p) => p[0]).join(', ') : ''}${s.local ? ', and in some areas a local income tax' : ''}.`],
    [`Is this ${s.n} paycheck calculator accurate?`, `It follows IRS Publication 15-T for federal withholding and ${s.n}'s ${YEAR} rates, deductions and exemptions from the state revenue department and the Tax Foundation's ${YEAR} state table. Your real paycheck can differ by a few dollars because employers use withholding tables, and the state withholding form you filed may differ from the defaults here.`]
  ];
  const [faqHTML, faqLD] = faqBlock(faqs);
  const others = ['TX', 'CA', 'FL', 'NY', 'IL', 'PA', 'OH', 'GA', 'NC', 'WA'].filter((x) => x !== k).slice(0, 8);
  const extra = [[`${s.n} tax agency (official site)`, E.DOR[k]], E.SOURCES.states[0]];
  if (s.pay) extra.push(E.SOURCES.states[1]);
  if (k === 'MD') extra.push(E.SOURCES.states[2]);
  const body = `${head({ title, desc, p: slug, ld: [webPageLD(slug, title, desc, { '@type': 'State', name: s.n }), appLD(slug, `${s.n} paycheck calculator`, desc), bcLD, faqLD] })}
${header(slug)}
<main id="main" class="wrap">
${bc}
<section class="hero"><span class="eyebrow">${s.none ? 'No state income tax' : 'State income tax'} · ${YEAR}</span>${revealH1(`${s.n}${k === 'NC' ? ' (NC)' : ''} paycheck calculator`, [s.n.split(' ')[0]])}${trust()}
<p class="lead">Use it as a ${s.n} salary calculator or ${s.n} take home pay calculator: enter a salary or hourly wage and see your ${s.n} paycheck after tax.</p>
<div class="answer"><div class="k">Quick answer</div><p>On a <b>$75,000</b> salary a single filer in ${s.n} takes home <b>${money(r75.net)}</b> a year (${money(r75.net / 26, 2)} every two weeks) in ${YEAR}. ${facts[0]}</p></div></section>
<div class="calc">${paycheckForm({ fixedState: k })}${PAY_OUT}</div>
<div class="grid2"><article class="article fade">
<h2>${s.n} take-home pay at common salaries (${YEAR})</h2>
<div class="tbl-wrap"><table class="data"><caption>Single filer, paid every two weeks, no 401(k) or benefits${k === 'MD' ? ', Montgomery County tax' : ''}${s.local && k !== 'MD' ? ', no local tax' : ''}.</caption><thead><tr><th scope="col">Salary</th><th scope="col">Federal tax</th><th scope="col">FICA</th><th scope="col">${s.none ? 'State payroll' : 'State + local'}</th><th scope="col">Take-home / yr</th><th scope="col">Per paycheck</th></tr></thead><tbody>
${rows.map((r) => `<tr><td>${money(r.gross)}</td><td>${money(r.federal)}</td><td>${money(r.socialSecurity + r.medicare)}</td><td>${money(r.stateTax + r.local + r.statePayrollTotal)}</td><td><b>${money(r.net)}</b></td><td>${money(r.net / 26, 2)}</td></tr>`).join('')}
</tbody></table></div>
<h2>${s.n} paycheck taxes in ${YEAR}</h2><ul>${facts.map((x) => `<li>${x}</li>`).join('')}</ul>
${STATE_NOTES[k] ? `<p>${STATE_NOTES[k]}</p>` : ''}
${bracketTable(s)}
<h2>How your ${s.n} paycheck is calculated</h2>
<ol><li><b>Gross pay</b> for the period: salary ÷ pay periods, or hours × rate (overtime at 1.5×).</li>
<li><b>Pre-tax deductions</b> come off first: 401(k) lowers income tax${k === 'PA' ? ' (federal only in Pennsylvania)' : ''}; Section 125 health premiums also lower Social Security and Medicare.</li>
<li><b>Federal income tax</b> uses IRS Publication 15-T's percentage method: the ${YEAR} standard deduction (${money(E.FED.std.single)} single, ${money(E.FED.std.married)} joint) and brackets from 10% to 37%, minus W-4 credits.</li>
<li><b>FICA</b>: 6.2% Social Security on the first ${money(E.FED.ssWageBase)} and 1.45% Medicare (plus 0.9% above $200,000).</li>
${s.none ? '' : `<li><b>${s.n} income tax</b> on wages minus the state deductions and exemptions above.</li>`}
${s.pay ? `<li><b>${s.n} payroll deductions</b>: ${s.pay.map((p) => p[0]).join(', ')}.</li>` : ''}
${s.local ? '<li><b>Local tax</b> if your city or county charges one.</li>' : ''}</ol>
${faqHTML}
<h2>Other state paycheck calculators</h2><div class="cards">${others.map((x) => `<a class="card" href="/${E.STATES[x].slug}-paycheck-calculator/"><h3>${E.STATES[x].n}</h3><p>${E.STATES[x].none ? 'No state income tax' : 'Take-home after state tax'}</p></a>`).join('')}</div>
<p><a href="/take-home-pay-calculator/">Compare ${s.n} with every state for your salary →</a></p>
${sourcesBlock(extra)}
</article>${sideBox(slug)}</div>
</main>
${footer()}
${scripts(true)}`;
  write(slug, body, ['TX', 'CA', 'FL', 'IL', 'NC', 'NJ', 'OH', 'PA', 'NY', 'VA', 'GA', 'MD'].includes(k) ? 0.9 : 0.8);
}

// ------------------------------------------------------------------ home
function home() {
  const title = `Paycheck Calculator ${YEAR}: Salary & Take Home Pay, All 50 States`;
  const desc = `Free ${YEAR} paycheck and salary calculator for every US state. See your take home pay after federal, FICA and state taxes, and where every dollar goes.`;
  const tx = E.paycheck({ salary: 60000, state: 'TX', periods: 26 });
  const faqs = [
    ['How do I calculate my take-home pay?', `Start with gross pay for the period, subtract pre-tax deductions (401(k), health premiums), then federal income tax (IRS Pub. 15-T), Social Security (6.2%), Medicare (1.45%), and state and local tax. For example, $60,000 in Texas leaves a single filer <b>${money(tx.net)}</b> a year, ${money(tx.net / 26, 2)} per biweekly check.`],
    ['How much federal tax is taken out of my paycheck?', `It depends on your W-4, pay and pay frequency. Withholding is based on your yearly pay minus the ${YEAR} standard deduction (${money(E.FED.std.single)} single, ${money(E.FED.std.married)} married joint), taxed at brackets from 10% to 37%, spread across your paychecks.`],
    ['What percentage of my paycheck goes to taxes?', 'For most full-time workers, 15% to 30% of gross pay goes to federal, FICA and state taxes combined. FICA alone is 7.65%. The breakdown above shows your exact share in cents of each dollar.'],
    ['Which states have no income tax?', 'Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington and Wyoming do not tax wages. Washington still withholds paid leave and long-term care premiums, and Alaska withholds 0.5% for unemployment insurance.'],
    ['Are these paycheck calculations accurate?', `They follow the ${YEAR} IRS withholding method and each state's ${YEAR} rates, and are checked against worked examples. Every page lists its sources and when it was last updated. Your employer's payroll system may round differently by a few dollars.`]
  ];
  const [faqHTML, faqLD] = faqBlock(faqs);
  const core = CALCS.filter((c) => c.tag === 'Core tool');
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: BRAND, inLanguage: 'en-US', publisher: { '@id': `${SITE}/#org` } },
    { '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE}/#org`, name: BRAND, url: `${SITE}/`, logo: `${SITE}/icon-512.png`, founder: reviewerPerson() },
    webPageLD('', title, desc), appLD('', 'Paycheck calculator', desc), faqLD
  ];
  const body = `${head({ title, desc, p: '', ld })}
${header('')}
<main id="main" class="wrap">
<section class="hero"><span class="eyebrow">${YEAR} tax year · all 50 states + DC</span>
${revealH1('Paycheck calculator: what you really take home', ['take', 'home'])}
<p class="lead">A free paycheck, salary and take home pay calculator that shows where every dollar goes: federal tax, Social Security, Medicare, state and local tax, and what lands in your bank. Built on IRS and state ${YEAR} figures.</p>${trust()}</section>
<div class="calc">${paycheckForm()}${PAY_OUT}</div>
<section class="fade"><h2>Tools the payroll sites don't give you</h2><div class="cards">
${core.map((c) => `<a class="card" href="/${c.slug}/"><span class="tag">${c.tag}</span><h3>${esc(c.short)}</h3><p>${esc(c.card)}</p></a>`).join('')}
<a class="card" href="/guides/pay-stub-explained/"><span class="tag">Guide</span><h3>Pay stub explained</h3><p>What FITW, OASDI, SDI and every other stub line mean.</p></a>
</div></section>
<section class="fade" id="states"><h2>Paycheck calculator by state</h2><ul class="states">${E.ABBR.map((k) => `<li><a href="/${E.STATES[k].slug}-paycheck-calculator/">${E.STATES[k].n}</a></li>`).join('')}</ul></section>
<div class="grid2"><article class="article fade">
<h2>How the paycheck calculator works</h2>
<p>It annualizes your pay, applies the ${YEAR} federal withholding method from IRS Publication 15-T for a 2020-or-later W-4, adds Social Security and Medicare, then your state's income tax and employee payroll taxes, and divides by your number of paychecks. Pre-tax 401(k) contributions lower income tax but not FICA; Section 125 health premiums lower both.</p>
<div class="formula">Take-home = gross − pre-tax deductions − federal income tax − Social Security − Medicare − state &amp; local tax − state payroll taxes − after-tax deductions</div>
<h2>New for 2026: tips, overtime, seniors and second jobs</h2>
<p>Open "Tips, overtime, age 65+ and a second job" under the calculator. Tips up to $25,000, the overtime premium up to $12,500 ($25,000 joint), car loan interest up to $10,000 and $6,000 per person 65+ are deductible on your federal return for 2025 to 2028. The calculator applies them as if you claimed them on your W-4, and fills in your W-4 Step 3 and Step 4 numbers so your paychecks match. Add a second job or your spouse's pay and it works out the extra withholding (Step 4c) that stops a surprise bill in April.</p>
${mathBlock()}
${faqHTML}
${sourcesBlock()}
</article>${sideBox('')}</div>
</main>
${footer()}
${scripts(true)}`;
  write('', body, 1.0);
}

// ------------------------------------------------------------------ hub and info pages
function prosePage(p, title, desc, h1, bodyHTML, { ld = [], crumb, priority = 0.5, index = true, calc = false } = {}) {
  const [bc, bcLD] = crumbs([['', 'Home'], [p, crumb || h1]]);
  const html = `${head({ title, desc, p, ld: [webPageLD(p, title, desc), bcLD, ...ld], noindex: !index })}
${header(p)}
<main id="main" class="wrap">${bc}<section class="hero">${revealH1(h1)}${trust()}</section>
<div class="grid2"><article class="article">${bodyHTML}</article>${sideBox(p)}</div></main>
${footer()}
${scripts(calc)}`;
  write(p, html, priority, index);
}

function calculatorsHub() {
  const groups = {};
  CALCS.forEach((c) => (groups[c.tag] = groups[c.tag] || []).push(c));
  const order = ['Core tool', 'Paycheck', 'Tax', 'Salary', 'Hourly', 'Freelance', 'FIRE', 'Savings', 'Debt'];
  const body = `<p class="lead">Every calculator on ${BRAND}, free and private: the maths runs in your browser and nothing you type is sent anywhere.</p>
<h2>Paycheck calculators</h2><div class="cards"><a class="card" href="/"><span class="tag">Paycheck</span><h3>Paycheck calculator</h3><p>Take-home pay for any state, salary or hourly.</p></a></div>
${order.filter((g) => groups[g]).map((g) => `<h2>${g === 'Core tool' ? 'Pay decisions' : g}</h2><div class="cards">${groups[g].map((c) => `<a class="card" href="/${c.slug}/"><span class="tag">${c.tag}</span><h3>${esc(c.short)}</h3><p>${esc(c.card)}</p></a>`).join('')}</div>`).join('')}
<h2>State paycheck calculators</h2><ul class="states">${E.ABBR.map((k) => `<li><a href="/${E.STATES[k].slug}-paycheck-calculator/">${E.STATES[k].n}</a></li>`).join('')}</ul>`;
  const itemList = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: CALCS.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/${c.slug}/`, name: c.short })) };
  prosePage('calculators/', 'All Paycheck, Salary and Savings Calculators | Take Home Pay Atlas', 'Every free calculator on Take Home Pay Atlas: paycheck and take-home pay for all 50 states, raises, bonuses, overtime, salary conversions, FIRE and savings.', 'All calculators', body, { ld: [itemList], priority: 0.8 });
}

function methodology() {
  const S = E.STATES;
  const fedRows = ['single', 'married', 'hoh'].map((st) => `<tr><td>${{ single: 'Single', married: 'Married filing jointly', hoh: 'Head of household' }[st]}</td><td>${money(E.FED.std[st])}</td><td>${E.FED.brackets[st].map(([f, r]) => `${pct(r)} over ${money(f)}`).join(', ')}</td></tr>`).join('');
  const body = `<p class="lead">How every ${BRAND} calculator works, which figures it uses, where they come from, and what it leaves out. Tax data last checked <b>${human(E.DATA_CHECKED)}</b> for tax year <b>${YEAR}</b>.</p>
<h2>Review process</h2>
<p>Each calculator's formulas, worked examples and tax tables are reviewed by <a href="/${REVIEWER.path}">${REVIEWER.name}</a>, a former accountant who handled payroll and salary processing. The tax engine is tested against hand-worked examples (federal brackets, Social Security cap, additional Medicare, California, New York City, Maryland county, Pennsylvania 401(k) treatment, bonus withholding and self-employment tax) before every release.</p>
<h2>Federal income tax (${YEAR})</h2>
<p>Withholding follows the percentage method in IRS Publication 15-T for a Form W-4 from 2020 or later with the Step 2 box unchecked. Those tables subtract the standard deduction from annualized wages, so the calculator computes tax on (annual wages − pre-tax deductions − standard deduction) with the ${YEAR} brackets, subtracts W-4 Step 3 credits (${money(E.FED.ctc)} per child under 17, $500 per other dependent), adds any extra withholding, and divides by the number of paychecks.</p>
<div class="tbl-wrap"><table class="data" style="white-space:normal"><thead><tr><th scope="col">Filing status</th><th scope="col">Standard deduction</th><th scope="col" style="text-align:left">Brackets</th></tr></thead><tbody>${fedRows}</tbody></table></div>
<p>Bonuses use the supplemental flat rate of 22% (37% above $1 million in a year), per IRS Publication 15, section 7.</p>
<h2>Social Security and Medicare</h2>
<p>Social Security: 6.2% of wages up to ${money(E.FED.ssWageBase)} (SSA, ${YEAR}). Medicare: 1.45% of all wages, plus 0.9% additional Medicare on wages above $200,000, which employers withhold regardless of filing status. Section 125 health premiums are excluded from FICA wages; 401(k) deferrals are not. Self-employment tax uses 92.35% of net profit at 15.3%.</p>
<h2>State and local taxes</h2>
<p>State brackets, standard deductions, personal exemptions and exemption credits come from each state's revenue department as compiled in the Tax Foundation's <i>State Individual Income Tax Rates and Brackets, ${YEAR}</i>. Where a state had not published its ${YEAR} inflation adjustment when that table was compiled, the ${YEAR - 1} figure is used, as the table notes. Employee payroll taxes (disability insurance, paid family and medical leave, unemployment, transit and long-term care) use the ${YEAR} rates and wage caps published by each state agency.</p>
<p>Each state page links to that state's official tax agency.</p>
<h2>Assumptions and limitations</h2>
<ul>
<li>Head of household uses single-filer state brackets and deductions in states that do not publish a separate schedule for it.</li>
<li>State income tax is calculated from wages only, as annual liability. State withholding formulas can differ slightly from the final tax.</li>
<li>Not modeled: New York's tax benefit recapture above $107,650, Connecticut's personal tax credit, Oregon's and Missouri's federal tax subtraction, Arkansas's low-income tax table, Maine's deduction phase-outs, Vermont's minimum tax above $150,000, Yonkers and other city taxes not listed, and itemized deductions.</li>
<li>Paid family leave shares assume the employee pays the largest share the state allows (for example 0.44% in Colorado and Minnesota, 0.81% in Washington, 0.6% in Oregon). Small employers may pay less or nothing.</li>
<li>Local taxes: New York City and all Maryland counties are built in; elsewhere you can enter your local rate. Anne Arundel and Frederick counties use graduated rates; the middle-income rate is shown.</li>
<li>Results do not include tax credits claimed only on the return (EITC, education, energy) or the new deductions for tips, overtime and seniors, except where a calculator says so.</li>
</ul>
<h2>Update policy</h2>
<p>Figures are reviewed every January when the IRS and states publish new withholding tables, and whenever a state changes its rates mid-year. Each page shows the date its content last changed. Found an error? <a href="/contact/?topic=problem">Tell us</a> and we fix it fast.</p>
<h2>All sources</h2>
<ul class="sources">${[...E.SOURCES.federal, ...E.SOURCES.states].map(([t, u]) => `<li><a href="${u}" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>
<h3>State tax agencies</h3><ul class="states">${E.ABBR.map((k) => `<li><a href="${E.DOR[k]}" rel="noopener">${S[k].n}</a></li>`).join('')}</ul>`;
  prosePage('methodology/', `Methodology and Sources: How We Calculate Your Paycheck (${YEAR})`, `How Take Home Pay Atlas calculates take-home pay: ${YEAR} IRS withholding method, FICA, state tax data, sources, review process, assumptions and limits.`, 'Methodology and sources', body, { priority: 0.6, crumb: 'Methodology' });
}

function about() {
  const body = `<p class="lead">${BRAND} is a free set of US paycheck and salary calculators. It exists to answer one question clearly: how much of what you earn actually reaches you, and where does the rest go?</p>
<h2>What makes it different</h2>
<ul><li><b>Every state, side by side.</b> See one salary in all 50 states and DC, or compare two job offers in different states.</li>
<li><b>Decisions, not just numbers.</b> A raise reality check, bonus tax explained, and a breakdown of every paycheck dollar.</li>
<li><b>Sources on every page.</b> Each result cites the IRS and state rules behind it, with the date it was last updated.</li>
<li><b>Private.</b> All maths runs in your browser. Nothing you type is stored or sent.</li></ul>
<h2>Who checks the numbers</h2>
<p>Calculators are reviewed by <a href="/${REVIEWER.path}">${REVIEWER.name}</a>, a former accountant who handled payroll and salary processing. Read the <a href="/methodology/">methodology</a> for the exact formulas and sources.</p>
<h2>How the site is funded</h2>
<p>The site may show ads and may link to payroll or tax software we think is useful. That never changes a calculation. See our <a href="/terms/">terms</a> and <a href="/privacy-policy/">privacy policy</a>.</p>`;
  prosePage('about/', `About ${BRAND}: Free US Paycheck and Salary Calculators`, `${BRAND} offers free US paycheck and salary calculators for all 50 states, with sources on every page and reviewed by a former accountant.`, `About ${BRAND}`, body, { crumb: 'About' });
}

function reviewer() {
  const person = Object.assign({ '@context': 'https://schema.org' }, reviewerPerson(), { hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'Bachelor of Science in Computer Science' } });
  const body = `<div class="reviewer" style="margin:6px 0 20px"><span class="avatar" aria-hidden="true" style="width:72px;height:72px;font-size:1.4rem">TA</span><p style="margin:0"><b>${REVIEWER.name}</b><br>${REVIEWER.role}<br>Reviewer of all ${BRAND} calculators</p></div>
<h2>Experience</h2>
<ul><li><b>Accountant</b> at a college: kept financial records, managed the institution's accounts and ran monthly salary processing, including deductions and withholding.</li>
<li><b>Bachelor of Science in Computer Science</b> (2023), which he uses to build and test the calculation engine behind this site.</li>
<li>Freelance account management for online sellers, including advertising spend and account reporting.</li></ul>
<h2>What he reviews</h2>
<p>Every formula, tax table and worked example on ${BRAND}: federal withholding under IRS Publication 15-T, Social Security and Medicare, each state's ${YEAR} income tax and payroll deductions, bonus withholding and self-employment tax. Each page shows the date it was last reviewed and links to its sources.</p>
<h2>What he is not</h2>
<p>Tayyab is not a CPA, enrolled agent or attorney, and ${BRAND} does not give personal tax advice. For decisions about your own taxes, talk to a licensed tax professional.</p>
<p><a href="/contact/?topic=problem">Report an error in a calculation</a></p>`;
  prosePage(REVIEWER.path, `${REVIEWER.name}: Reviewer, Former Accountant | ${BRAND}`, `${REVIEWER.name} is a former accountant who handled payroll and salary processing and reviews every ${BRAND} calculator against IRS and state sources.`, REVIEWER.name, body, { ld: [person], crumb: REVIEWER.name, priority: 0.5 });
}

function stubGuide() {
  const rows = STUB_LINES.map(([a, b]) => `<tr><td style="white-space:normal"><b>${esc(a)}</b></td><td style="text-align:left;white-space:normal">${esc(b)}</td></tr>`).join('');
  const faqs = [['What does OASDI mean on my pay stub?', 'OASDI is Old-Age, Survivors and Disability Insurance: Social Security. It is 6.2% of wages up to $184,500 in 2026.'],
    ['What is FITW on a pay stub?', 'Federal income tax withheld. It is based on your W-4 and is a prepayment of your yearly federal income tax.'],
    ['Why does my pay stub show SDI?', 'You work in a state with state disability insurance: California, New Jersey, New York, Rhode Island or Hawaii. It funds short-term disability and, in some states, paid family leave.']];
  const [faqHTML, faqLD] = faqBlock(faqs);
  const body = `<p class="lead">A plain-English translator for every line on a US pay stub, written by a former payroll accountant.</p>
<div class="answer"><div class="k">Quick answer</div><p>Your pay stub starts with <b>gross pay</b>, lists taxes (federal income tax, Social Security, Medicare, state and local tax) and deductions (401(k), health insurance), and ends with <b>net pay</b>, the amount deposited. The table below decodes every common abbreviation.</p></div>
<div class="tbl-wrap"><table class="data"><thead><tr><th scope="col">Stub line</th><th scope="col" style="text-align:left">What it means</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>Check your stub in 3 steps</h2><ol><li>Confirm the hours and rate (or salary ÷ pay periods) match your gross pay.</li><li>Compare each tax line with the <a href="/">paycheck calculator</a> for your state.</li><li>Check the YTD totals; at year end they should match your W-2.</li></ol>
${faqHTML}`;
  prosePage('guides/pay-stub-explained/', 'Pay Stub Explained: What Every Line and Abbreviation Means', 'What FITW, OASDI, MED, SDI, FLI, SUI, Section 125 and every other pay stub abbreviation means, explained by a former payroll accountant.', 'Pay stub explained, line by line', body, { ld: [faqLD], crumb: 'Pay stub explained', priority: 0.6 });
}

function contact() {
  const body = `<p class="lead">Found a wrong number, want a new calculator, or have a question? Send a message. ${REVIEWER.name} reads every one.</p>
<form id="contact-form" class="form" method="post" action="/api/contact" novalidate>
<div class="field"><label for="c-topic">Topic</label><select id="c-topic" name="topic"><option value="general">General question</option><option value="problem">Report a calculation error</option><option value="suggest">Suggest a calculator</option><option value="feedback">Feedback</option></select></div>
<div class="field"><label for="c-name">Name</label><input type="text" id="c-name" name="name" required minlength="2" maxlength="80" autocomplete="name"></div>
<div class="field"><label for="c-email">Email</label><input type="email" id="c-email" name="email" required maxlength="254" autocomplete="email"></div>
<div class="field"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required minlength="10" maxlength="3000" rows="6"></textarea></div>
<div class="hp" aria-hidden="true"><label for="c-web">Leave this empty</label><input type="text" id="c-web" name="website" tabindex="-1" autocomplete="off"></div>
${TURNSTILE_SITEKEY ? `<div class="cf-turnstile" data-sitekey="${TURNSTILE_SITEKEY}"></div>` : ''}
<button class="btn" type="submit">Send message</button>
<p id="form-msg" class="msg" role="status" hidden></p>
<p class="note">We only use your email to reply. Please don't include Social Security numbers or other sensitive data.</p>
</form>`;
  prosePage('contact/', `Contact ${BRAND}: Report an Error or Suggest a Calculator`, `Contact ${BRAND} to report a calculation error, suggest a new paycheck or salary calculator, or ask a question. We read every message and fix errors fast.`, `Contact ${BRAND}`, body, { crumb: 'Contact', priority: 0.3 });
}

function privacy() {
  const body = `<p>Last updated <time datetime="${MOD}">${MODH}</time>.</p>
<h2>Summary</h2><p>Calculators run entirely in your browser. The numbers you type are never sent to us or stored on our servers.</p>
<h2>What we collect</h2><ul>
<li><b>Contact form:</b> your name, email and message, stored for up to 180 days so we can reply, then deleted.</li>
<li><b>Cookie-free statistics:</b> Cloudflare Web Analytics counts page views without cookies or personal identifiers.</li>
<li><b>Your cookie choice</b> is saved in your browser's local storage.</li>
<li><b>Optional analytics and ads:</b> only if you choose "Accept all", we may load Google Analytics and Google AdSense, which set cookies. You can change your choice any time with "Cookie settings" in the footer.</li></ul>
<h2>Security</h2><p>The site is served only over HTTPS with strict security headers. Contact messages are protected by server-side validation, rate limiting and spam checks.</p>
<h2>Your rights</h2><p>You can ask us to see or delete any message you sent through the <a href="/contact/">contact form</a>. California residents have the right to know, delete and opt out of the sale or sharing of personal information; we do not sell personal information.</p>
<h2>Children</h2><p>This site is not directed at children under 13.</p>
<h2>Changes</h2><p>We will post any change to this policy on this page with a new date.</p>`;
  prosePage('privacy-policy/', `Privacy Policy: Your Data and Cookies | ${BRAND}`, `${BRAND} privacy policy: calculators run in your browser, what the contact form stores, cookie-free analytics, optional cookies only with your consent.`, 'Privacy policy', body, { crumb: 'Privacy policy', priority: 0.2 });
}
function terms() {
  const body = `<p>Last updated <time datetime="${MOD}">${MODH}</time>.</p>
<h2>Estimates, not advice</h2><p>${BRAND} calculators give estimates based on published ${YEAR} federal and state tax rules and the information you enter. They are not tax, legal, payroll, investment or financial advice, and they do not create any professional relationship. Your employer's payroll system and your tax return determine the real amounts. Talk to a licensed tax professional before acting on a result.</p>
<h2>Accuracy</h2><p>We check figures against official sources and update them when the rules change, but we cannot guarantee that every result is complete, current or right for your situation. See the <a href="/methodology/">methodology</a> for what is and isn't modeled.</p>
<h2>Use of the site</h2><p>You may use the calculators for personal and business purposes. Don't attempt to disrupt the site, overload it with automated requests or misuse the contact form.</p>
<h2>Links and ads</h2><p>We may link to other websites or show ads. We are not responsible for their content.</p>
<h2>Liability</h2><p>To the extent allowed by law, ${BRAND} is not liable for any loss arising from use of the site or reliance on its results.</p>
<h2>Contact</h2><p>Questions about these terms: <a href="/contact/">contact us</a>.</p>`;
  prosePage('terms/', `Terms of Use and Disclaimer | ${BRAND}`, `${BRAND} terms of use and disclaimer: calculators give estimates based on ${YEAR} tax rules, not tax, legal or financial advice. See what we model.`, 'Terms of use and disclaimer', body, { crumb: 'Terms', priority: 0.2 });
}
function notFound() {
  const html = `${head({ title: `Page Not Found (404) | ${BRAND} Paycheck Calculators`, desc: `The page you were looking for doesn't exist. Try the ${BRAND} paycheck calculator or pick a state to see your take-home pay after taxes.`, p: '404.html', noindex: true })}
${header('404.html')}
<main id="main" class="wrap"><section class="hero"><h1>Page not found</h1><p class="lead">That page doesn't exist or has moved. Try one of these:</p>
<div class="cards"><a class="card" href="/"><h3>Paycheck calculator</h3><p>Take-home pay in any state.</p></a><a class="card" href="/take-home-pay-calculator/"><h3>All 50 states</h3><p>One salary, every state.</p></a><a class="card" href="/calculators/"><h3>All calculators</h3><p>Raises, bonuses, overtime and more.</p></a></div></section></main>
${footer()}
${scripts(false)}`;
  write('404.html', html, 0, false);
}

// ------------------------------------------------------------------ robots, sitemap, llms.txt, headers, manifest
function extras() {
  const ai = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Amazonbot', 'Meta-ExternalAgent', 'DuckAssistBot', 'Bingbot'];
  fs.writeFileSync(path.join(OUT, 'robots.txt'), ai.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /api/\n`).join('\n') + `\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  const urls = PAGES.map(([p, pr]) => `  <url><loc>${SITE}/${p}</loc><lastmod>${NEW_DATES[p].date}</lastmod><priority>${pr.toFixed(1)}</priority></url>`).join('\n');
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  // llms.txt: a plain summary for AI assistants, with the figures behind the answers so they can be quoted with a source
  const tx = E.paycheck({ salary: 75000, state: 'TX', periods: 26 });
  const llms = [`# ${BRAND}`, '', `> Free US paycheck and salary calculators for all 50 states and DC, tax year ${YEAR}. Every result shows federal income tax, Social Security, Medicare, state and local tax and take-home pay, with IRS and state sources. Reviewed by ${REVIEWER.name}, former accountant. Data checked ${E.DATA_CHECKED}.`, '',
    '## Key figures used', '', `- Federal standard deduction ${YEAR}: ${money(E.FED.std.single)} single, ${money(E.FED.std.married)} married filing jointly, ${money(E.FED.std.hoh)} head of household (IRS Rev. Proc. 2025-32).`,
    `- Federal brackets ${YEAR} (single): ${E.FED.brackets.single.map(([f, r]) => `${pct(r)} over ${money(f)}`).join('; ')}.`, `- Social Security 6.2% up to ${money(E.FED.ssWageBase)}; Medicare 1.45% plus 0.9% above $200,000.`,
    '- Federal supplemental (bonus) withholding: 22%, 37% above $1 million.', `- Example: $75,000 single in Texas takes home ${money(tx.net)} a year in ${YEAR}.`, '',
    '## Calculators', '', `- [Paycheck calculator](${SITE}/): take-home pay for any state, salary or hourly.`, ...CALCS.map((c) => `- [${c.short}](${SITE}/${c.slug}/): ${c.card}`), '',
    '## State paycheck calculators', '', ...E.ABBR.map((k) => { const r = E.paycheck({ salary: 75000, state: k, periods: 26, county: 'Montgomery' }); return `- [${E.STATES[k].n}](${SITE}/${E.STATES[k].slug}-paycheck-calculator/): $75,000 single takes home ${money(r.net)} a year.`; }), '',
    '## About', '', `- [Methodology and sources](${SITE}/methodology/)`, `- [Reviewer: ${REVIEWER.name}](${SITE}/${REVIEWER.path})`, `- [Pay stub explained](${SITE}/guides/pay-stub-explained/)`, ''];
  fs.writeFileSync(path.join(OUT, 'llms.txt'), llms.join('\n'));
  // security headers (Cloudflare static assets read _headers). No inline scripts anywhere, so script-src has no 'unsafe-inline'.
  fs.writeFileSync(path.join(OUT, '_headers'), `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://challenges.cloudflare.com https://www.googletagmanager.com https://pagead2.googlesyndication.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com https://*.google-analytics.com https://*.analytics.google.com; frame-src https://challenges.cloudflare.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/css/*
  Cache-Control: public, max-age=31536000, immutable
/js/*
  Cache-Control: public, max-age=31536000, immutable
`);
  fs.writeFileSync(path.join(OUT, 'site.webmanifest'), JSON.stringify({ name: BRAND, short_name: 'TakeHomePay', start_url: '/', display: 'standalone', background_color: '#f6f7fb', theme_color: '#0b7a55',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }));
}

// ------------------------------------------------------------------ main
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'src', 'engine.js'), path.join(OUT, 'js', 'engine.js'));
home();
CALCS.forEach(calcPage);
E.ABBR.forEach(statePage);
calculatorsHub(); methodology(); about(); reviewer(); stubGuide(); contact(); privacy(); terms(); notFound(); extras();
if (JSON.stringify(NEW_DATES) !== JSON.stringify(OLD_DATES)) {
  fs.writeFileSync(DATES_FILE, JSON.stringify(Object.fromEntries(Object.entries(NEW_DATES).sort()), null, 1) + '\n');
  console.log('page_dates.json updated: commit src/page_dates.json');
}
const files = fs.readdirSync(OUT, { recursive: true }).length;
console.log(`Built ${PAGES.length} indexable pages, ${files} files -> dist/ (site URL ${SITE})`);
