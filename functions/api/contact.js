// POST /api/contact (called from worker/index.js)
// Server-side validation + spam protection (honeypot, minimum fill time, rate limit, optional Turnstile).
// Messages are stored in the KV namespace bound as CONTACT_KV (free tier) and, when set up, emailed to the owner:
//   CONTACT_TO     verified destination address (environment variable, never in front-end code)
//   CONTACT_FROM   sender address on the site's domain
//   EMAIL          a send_email binding (Cloudflare Email Routing)
// Secrets (TURNSTILE_SECRET) live only in Cloudflare environment variables.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const TOPICS = { general: 'General question', feedback: 'Feedback', suggest: 'Suggest a calculator', problem: 'Report a calculation error' };

export async function handleContact(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  // only accept posts from our own pages
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ ok: false, error: 'Forbidden.' }, 403);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 20000) return json({ ok: false, error: 'Message too large.' }, 413);
  if (env.CONTACT_LIMITER) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.CONTACT_LIMITER.limit({ key: 'contact:' + ip });
    if (!success) return json({ ok: false, error: 'Too many messages in a short time. Please wait a minute and try again.' }, 429);
  }
  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: 'Invalid request.' }, 400); }
  const clean = (v, n) => String(v || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
  const name = clean(form.get('name'), 120), email = clean(form.get('email'), 300), message = clean(form.get('message'), 4000);
  const topic = TOPICS[String(form.get('topic') || 'general')] || TOPICS.general;
  const honeypot = String(form.get('website') || ''), elapsed = Number(form.get('elapsed') || 0);
  // bots fill hidden fields or submit instantly: pretend success, store nothing
  if (honeypot || elapsed < 3000) return json({ ok: true });
  const errors = [];
  if (name.length < 2 || name.length > 80) errors.push('Please enter your name (2-80 characters).');
  if (!EMAIL_RE.test(email) || email.length > 254) errors.push('Please enter a valid email address.');
  if (message.length < 10 || message.length > 3000) errors.push('Please write a message of 10-3000 characters.');
  if (errors.length) return json({ ok: false, error: errors.join(' ') }, 422);
  if (env.TURNSTILE_SECRET) {
    const body = new FormData();
    body.append('secret', env.TURNSTILE_SECRET); body.append('response', String(form.get('cf-turnstile-response') || ''));
    body.append('remoteip', request.headers.get('CF-Connecting-IP') || '');
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const out = await r.json().catch(() => ({}));
    if (!out.success) return json({ ok: false, error: 'Spam check failed. Please try again.' }, 403);
  }
  const canEmail = env.CONTACT_TO && env.EMAIL;
  if (!env.CONTACT_KV && !canEmail) return json({ ok: false, error: 'The contact form is not set up yet. Please try again later.' }, 503);
  const at = new Date().toISOString(), record = { topic, name, email, message, at };
  let saved = false, sent = false;
  if (env.CONTACT_KV) {
    await env.CONTACT_KV.put('msg:' + at + '-' + crypto.randomUUID().slice(0, 8), JSON.stringify(record), { expirationTtl: 60 * 60 * 24 * 180 });
    saved = true;
  }
  if (canEmail) {
    try {
      await env.EMAIL.send({ from: env.CONTACT_FROM, to: env.CONTACT_TO, replyTo: email, subject: `[Take Home Pay Atlas] ${topic} from ${name}`.slice(0, 150), text: `${topic}\nFrom: ${name} <${email}>\nSent: ${at}\n\n${message}` });
      sent = true;
    } catch (e) { console.log('contact email failed', String(e)); }
  }
  if (!saved && !sent) return json({ ok: false, error: 'Sorry, the message could not be sent. Please try again later.' }, 502);
  return json({ ok: true });
}
