/* Take Home Pay Atlas site script: cookie consent, phone menu, light micro-interactions, contact form. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- cookie consent: nothing optional loads until "Accept all". Essential storage only remembers this choice.
  var KEY = 'npa-consent', banner = document.getElementById('cookie');
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  // Optional tags (Google Analytics / AdSense) go here once their IDs exist. Cloudflare Web Analytics is cookie-free.
  var GA_ID = '';
  function loadOptional() {
    document.documentElement.setAttribute('data-consent', 'all');
    if (!GA_ID || /^(localhost|127\.)/.test(location.hostname)) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', GA_ID, { anonymize_ip: true });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; document.head.appendChild(s);
  }
  if (banner) {
    var c = get();
    if (!c) banner.hidden = false; else if (c === 'all') loadOptional();
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent]'); if (!b) return;
      set(b.getAttribute('data-consent')); banner.hidden = true;
      if (b.getAttribute('data-consent') === 'all') loadOptional();
    });
    document.querySelectorAll('[data-open-cookie]').forEach(function (x) {
      x.addEventListener('click', function () { banner.hidden = false; var f = banner.querySelector('button'); if (f) f.focus(); });
    });
  }

  // ---- phone menu
  var hdr = document.querySelector('.site-header'), mb = document.getElementById('menu-btn');
  if (mb) mb.addEventListener('click', function () {
    var open = hdr.classList.toggle('open');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // ---- spotlight cards: the glow follows the pointer (CSS reads --mx / --my)
  if (!reduce) document.addEventListener('pointermove', function (e) {
    var card = e.target.closest && e.target.closest('.card'); if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  // ---- fade sections in as they scroll into view
  var fades = document.querySelectorAll('.fade');
  if (reduce || !('IntersectionObserver' in window)) fades.forEach(function (el) { el.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    fades.forEach(function (el) { io.observe(el); });
  }

  // ---- contact form: client checks, then the Worker validates again on the server
  var form = document.getElementById('contact-form');
  if (form) {
    var started = Date.now(), msg = document.getElementById('form-msg');
    var t = new URLSearchParams(location.search).get('topic'); if (t && form.topic) form.topic.value = t;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var fd = new FormData(form); fd.append('elapsed', String(Date.now() - started));
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      fetch('/api/contact', { method: 'POST', body: fd }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (d) {
          msg.hidden = false; msg.className = 'msg ' + (d.ok ? 'ok' : 'err');
          msg.textContent = d.ok ? 'Thanks, your message was sent. Tayyab reads every one.' : (d.error || 'Sorry, something went wrong. Please try again.');
          if (d.ok) form.reset();
        }).catch(function () { msg.hidden = false; msg.className = 'msg err'; msg.textContent = 'Network error. Please try again.'; })
        .then(function () { btn.disabled = false; });
    });
  }
})();
