// Regenerates favicon.ico, apple-touch-icon.png, icon-192/512.png and og-image.png from static/favicon.svg.
// After running, compress with Pillow: og-image quantize(256, dither) and optimize=True on the icons (keeps every file under 150 KB).
// Needs Playwright with a Chromium/Chrome (dev machines only; the built files are committed).
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), st = path.join(root, 'static');
const svg = fs.readFileSync(path.join(st, 'favicon.svg'), 'utf8');
const b = await pw.chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined });
const p = await b.newPage();
async function icon(size, pad, bg) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<body style="margin:0;background:${bg || 'transparent'};display:grid;place-items:center;width:${size}px;height:${size}px">${svg.replace('<svg', `<svg width="${size - pad * 2}" height="${size - pad * 2}"`)}</body>`);
  return p.screenshot({ omitBackground: !bg, type: 'png' });
}
fs.writeFileSync(path.join(st, 'icon-512.png'), await icon(512, 0));
fs.writeFileSync(path.join(st, 'icon-192.png'), await icon(192, 0));
fs.writeFileSync(path.join(st, 'apple-touch-icon.png'), await icon(180, 0, '#ffffff'));
const png32 = await icon(32, 0);
// ICO container holding one 32x32 PNG
const h = Buffer.alloc(22); h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h.writeUInt8(32, 6); h.writeUInt8(32, 7); h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(png32.length, 14); h.writeUInt32LE(22, 18);
fs.writeFileSync(path.join(st, 'favicon.ico'), Buffer.concat([h, png32]));
await p.setViewportSize({ width: 1200, height: 630 });
const font = fs.readFileSync(path.join(st, 'fonts/inter.woff2')).toString('base64');
await p.setContent(`<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${font})}body{margin:0;width:1200px;height:630px;font-family:I;background:#0a0e1a;color:#eef1f8;position:relative;overflow:hidden}
.b{position:absolute;border-radius:50%;filter:blur(70px)}.t{position:absolute;left:80px;top:150px;right:80px}h1{font-size:72px;line-height:1.05;letter-spacing:-2.5px;margin:0 0 24px;font-weight:800}
h1 span{background:linear-gradient(90deg,#34d399,#a5a0ff);-webkit-background-clip:text;color:transparent}p{font-size:30px;color:#b9c1d6;margin:0}.l{position:absolute;left:80px;top:62px;display:flex;gap:16px;align-items:center;font-size:34px;font-weight:800}.l b{color:#34d399}
.r{position:absolute;right:80px;bottom:64px;font-size:24px;color:#98a2bb}</style>
<div class="b" style="width:520px;height:520px;background:#10b98166;left:-80px;top:-120px"></div><div class="b" style="width:560px;height:560px;background:#4f46e566;right:-120px;bottom:-200px"></div>
<div class="l">${svg.replace('<svg', '<svg width="64" height="64"')}<span>50 State <b>Paycheck</b></span></div>
<div class="t"><h1>What you really <span>take home</span>,<br>in every state</h1><p>Free 2026 paycheck &amp; salary calculators for all 50 states</p></div>
<div class="r">Reviewed by Tayyab Ali, former accountant</div>`);
await p.waitForTimeout(200);
fs.writeFileSync(path.join(st, 'og-image.png'), await p.screenshot({ type: 'png' }));
await b.close();
console.log('images written');
