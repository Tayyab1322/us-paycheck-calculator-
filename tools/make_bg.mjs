// Generates the pay-slip / cheque-security background art (static SVG, no runtime cost).
// Run: node tools/make_bg.mjs  -> static/img/guilloche.svg, static/img/wave.svg, static/img/stub.svg
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('static/img', { recursive: true });
const f = (n) => Math.round(n * 10) / 10;

// 1) Guilloche rosette: spirograph (hypotrochoid) curves like the security print on a paycheck.
function hypo(R, r, d, steps, cx, cy) {
  const turns = r / gcd(R, r);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 * Math.PI * turns;
    pts.push(f(cx + (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t)) + ',' + f(cy + (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t)));
  }
  return 'M' + pts.join('L') + 'Z';
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
const curves = [
  [300, 41, 150, 1200, '#10b981', 1.1],
  [300, 59, 110, 1100, '#0ea5a4', 1],
  [220, 37, 120, 900, '#6366f1', .9],
];
writeFileSync('static/img/guilloche.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none" stroke-linejoin="round">` +
  curves.map(([R, r, d, s, c, w]) => `<path d="${hypo(R, r, d, s, 500, 500)}" stroke="${c}" stroke-width="${w}"/>`).join('') +
  `<circle cx="500" cy="500" r="455" stroke="#10b981" stroke-width="1"/><circle cx="500" cy="500" r="462" stroke="#10b981" stroke-width=".6" stroke-dasharray="2 5"/></svg>`);

// 2) Wave band: interlaced sine lines, tiles horizontally (period divides width), like a cheque border.
const W = 240, H = 60, lines = [];
for (let k = 0; k < 7; k++) {
  const pts = [];
  for (let x = 0; x <= W; x += 4) {
    const y = H / 2 + Math.sin((x / W) * 4 * Math.PI + k * 0.9) * (10 + k * 2) * Math.cos((x / W) * 2 * Math.PI) ;
    pts.push(f(x) + ',' + f(y));
  }
  lines.push(`<path d="M${pts.join('L')}" stroke="${k % 2 ? '#10b981' : '#6366f1'}" stroke-width=".8"/>`);
}
writeFileSync('static/img/wave.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none">${lines.join('')}</svg>`);

// 3) A pay stub slip: header, earnings / deductions rows, net pay box, perforated left edge, torn bottom.
const SW = 260, SH = 330;
let zig = `M0,0H${SW}V${SH - 10}`;
for (let x = SW; x > 0; x -= 10) zig += `L${x - 5},${SH}L${x - 10},${SH - 10}`;
zig += 'Z';
const row = (y, label, val, w = 110) =>
  `<text x="22" y="${y}">${label}</text><rect x="${SW - 22 - 60}" y="${y - 8}" width="60" height="8" rx="2" fill="#94a3b8" opacity=".55"/>` +
  `<path d="M${22 + w} ${y - 3}H${SW - 92}" stroke="#cbd5e1" stroke-dasharray="1 3"/>`;
writeFileSync('static/img/stub.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="10" fill="#475569">` +
  `<path d="${zig}" fill="#ffffff" stroke="#cbd5e1"/>` +
  `<rect x="0" y="0" width="${SW}" height="44" fill="#10b981"/>` +
  `<text x="22" y="27" fill="#fff" font-size="13" font-weight="700" letter-spacing="2">EARNINGS STATEMENT</text>` +
  Array.from({ length: 30 }, (_, i) => `<circle cx="8" cy="${56 + i * 9}" r="1.8" fill="#e2e8f0"/>`).join('') +
  `<text x="22" y="66" font-weight="700" fill="#0f172a">PAY PERIOD</text><rect x="${SW - 112}" y="58" width="90" height="8" rx="2" fill="#94a3b8" opacity=".55"/>` +
  `<path d="M22 78H${SW - 22}" stroke="#e2e8f0"/>` +
  `<text x="22" y="96" font-weight="700" fill="#10b981">EARNINGS</text>` +
  row(114, 'Regular') + row(130, 'Overtime') + row(146, 'Bonus') +
  `<path d="M22 158H${SW - 22}" stroke="#e2e8f0"/>` +
  `<text x="22" y="176" font-weight="700" fill="#ea580c">DEDUCTIONS</text>` +
  row(194, 'Federal tax', '', 120) + row(210, 'Social Sec.', '', 120) + row(226, 'Medicare', '', 120) + row(242, 'State tax', '', 120) +
  `<rect x="22" y="258" width="${SW - 44}" height="40" rx="6" fill="#ecfdf5" stroke="#10b981"/>` +
  `<text x="34" y="283" font-weight="700" font-size="12" fill="#047857">NET PAY</text><rect x="${SW - 120}" y="272" width="86" height="12" rx="3" fill="#10b981"/>` +
  `</svg>`);
console.log('wrote guilloche.svg, wave.svg, stub.svg');
