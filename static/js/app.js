/* Take Home Pay Atlas calculators. Every calculation runs in the browser with PayEngine (js/engine.js). Nothing is sent anywhere. */
(function () {
  'use strict';
  var E = window.PayEngine;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PER = { 52: 'week', 26: 'paycheck (every 2 weeks)', 24: 'paycheck (twice a month)', 12: 'month', 1: 'year' };
  var PERSHORT = { 52: 'Weekly', 26: 'Biweekly', 24: 'Semi-monthly', 12: 'Monthly', 1: 'Annual' };

  // ---------- formatting
  function money(v, dec) {
    if (!isFinite(v)) return '–';
    var d = dec == null ? (Math.abs(v) < 100 ? 2 : 0) : dec;
    return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function pct(v, d) { return isFinite(v) ? (v * 100).toFixed(d == null ? 1 : d) + '%' : '–'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ReactBits "CountUp": numbers roll to their new value (skipped for reduced motion)
  function countTo(el, value, fmt) {
    var from = +(el.getAttribute('data-v') || 0);
    el.setAttribute('data-v', value);
    if (reduce || !isFinite(from) || !isFinite(value) || Math.abs(value - from) < 0.5) { el.textContent = fmt(value); return; }
    var t0 = performance.now(), dur = 550;
    if (el._raf) cancelAnimationFrame(el._raf);
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (value - from) * e);
      if (k < 1) el._raf = requestAnimationFrame(step);
    })(t0);
  }

  // ---------- form helpers
  function val(f, name, def) {
    var el = f.elements[name]; if (!el) return def;
    if (el.length && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return def; } // radio group
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'number') { var n = parseFloat(el.value); return isFinite(n) ? n : def; }
    return el.value === '' ? def : el.value;
  }
  function out(root, name) { return root.querySelector('[data-o="' + name + '"]'); }
  function put(root, name, html) { var el = out(root, name); if (el) el.innerHTML = html; }
  function roll(root, name, v, fmt) { var el = out(root, name); if (el) countTo(el, v, fmt || function (x) { return money(x, 0); }); }

  // pay inputs shared by paycheck-type forms
  function payInput(f, prefix) {
    prefix = prefix || '';
    var periods = +val(f, prefix + 'periods', 26);
    var type = val(f, prefix + 'paytype', 'salary');
    var amount = val(f, prefix + 'amount', 0) || 0;
    var hours = val(f, prefix + 'hours', 40) || 0, ot = val(f, prefix + 'ot', 0) || 0;
    var salary = type === 'hourly' ? amount * (hours + ot * 1.5) * 52 : amount;
    var otPrem = (val(f, 'otprem', 0) || 0) + (type === 'hourly' ? amount * 0.5 * ot * 52 : 0);
    var st = val(f, prefix + 'state', f.getAttribute('data-state') || 'TX');
    return {
      salary: salary, state: st, status: val(f, 'status', 'single'), periods: periods,
      k401Pct: val(f, prefix + 'k401', 0), health: (val(f, prefix + 'health', 0) || 0) * periods, postTax: (val(f, prefix + 'posttax', 0) || 0) * periods,
      kids: val(f, 'kids', 0), otherDeps: val(f, 'deps', 0), extraWithholding: val(f, 'extra', 0),
      nyc: val(f, prefix + 'nyc', false), county: val(f, prefix + 'county', 'Montgomery'), localRate: val(f, prefix + 'local', 0),
      tips: val(f, 'tips', 0) || 0, otPremium: otPrem, carInterest: val(f, 'car', 0) || 0, age65: +val(f, 'age65', 0) || 0, otherJob: val(f, 'otherjob', 0) || 0
    };
  }

  // where every dollar goes: 100% bar + legend table (amount per period, per year, cents of each $1)
  function parts(r) {
    return [
      ['Take-home pay', r.net, 1],
      ['Federal income tax', r.federal, 2],
      ['Social Security + Medicare', r.socialSecurity + r.medicare, 3],
      ['State + local tax', r.stateTax + r.local + r.statePayrollTotal, 4],
      ['401(k) / retirement', r.k401, 5],
      ['Benefits + other deductions', r.health + r.postTax, 6]
    ].filter(function (p) { return p[1] > 0.004; });
  }
  function breakdownHTML(r, label) {
    var ps = parts(r), g = r.gross || 1;
    var bar = '<div class="bar" role="img" aria-label="' + esc(ps.map(function (p) { return p[0] + ' ' + Math.round(p[1] / g * 100) + '%'; }).join(', ')) + '">' +
      ps.map(function (p) { return '<i class="c' + p[2] + '" style="flex-grow:' + (p[1] / g).toFixed(4) + '" title="' + esc(p[0]) + ': ' + money(p[1] / r.periods) + ' (' + Math.round(p[1] / g * 100) + '¢ of each $1)"></i>'; }).join('') + '</div>';
    var rows = ps.map(function (p) {
      return '<tr><td><span class="sw c' + p[2] + '"></span>' + esc(p[0]) + '</td><td>' + money(p[1] / r.periods, 2) + '</td><td>' + money(p[1], 0) + '</td><td class="cents">' + Math.round(p[1] / g * 100) + '¢</td></tr>';
    }).join('');
    return (label ? '<h2 class="mini">' + esc(label) + '</h2>' : '') + bar +
      '<table class="legend"><thead><tr><th class="sr-only">Item</th><th class="sr-only">Per pay period</th><th class="sr-only">Per year</th><th class="sr-only">Cents of each dollar</th></tr></thead><tbody>' + rows +
      '<tr><td>Gross pay</td><td>' + money(r.gross / r.periods, 2) + '</td><td>' + money(r.gross, 0) + '</td><td>100¢</td></tr></tbody></table>';
  }
  function detailRows(r) {
    var rows = [['Gross pay', r.gross], ['Federal income tax', -r.federal], ['Social Security (6.2%)', -r.socialSecurity], ['Medicare (1.45%+)', -r.medicare]];
    if (r.stateTax) rows.push([r.stateName + ' income tax', -r.stateTax]);
    if (r.local) rows.push(['Local income tax', -r.local]);
    r.statePayroll.forEach(function (p) { rows.push([p.name, -p.amount]); });
    if (r.k401) rows.push(['401(k) contribution', -r.k401]);
    if (r.health) rows.push(['Pre-tax benefits', -r.health]);
    if (r.postTax) rows.push(['After-tax deductions', -r.postTax]);
    rows.push(['Take-home pay', r.net]);
    return '<div class="tbl-wrap"><table class="data"><thead><tr><th scope="col">Line</th><th scope="col">' + PERSHORT[r.periods] + '</th><th scope="col">Annual</th></tr></thead><tbody>' +
      rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + money(x[1] / r.periods, 2) + '</td><td>' + money(x[1], 0) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  // show the right local-tax box for the chosen state
  function syncLocal(f, prefix) {
    prefix = prefix || '';
    var sel = f.elements[prefix + 'state']; var st = sel ? sel.value : f.getAttribute('data-state');
    var s = E.STATES[st] || {};
    f.querySelectorAll('[data-local' + (prefix ? '="' + prefix + '"' : '') + ']').forEach(function (box) {
      var kind = box.getAttribute('data-kind');
      box.hidden = kind !== s.local;
      if (kind === 'rate' && s.local === 'rate') { var h = box.querySelector('small'); if (h) h.textContent = s.lh || ''; }
    });
  }

  // ---------- calculators
  var C = {};

  C.paycheck = function (f, root) {
    syncLocal(f);
    var ht = f.querySelector('[data-hourly]'); var hourly = val(f, 'paytype', 'salary') === 'hourly';
    f.querySelectorAll('[data-hourly]').forEach(function (x) { x.hidden = !hourly; });
    var lab = f.querySelector('[data-amount-label]'); if (lab) lab.textContent = hourly ? 'Hourly wage' : 'Annual salary';
    var o = payInput(f), r = E.paycheck(o);
    roll(root, 'net', r.net / r.periods, function (x) { return money(x, 2); });
    put(root, 'per', 'Take-home pay per ' + PER[r.periods]);
    put(root, 'sub', money(r.net, 0) + ' a year after taxes in ' + esc(r.stateName) + ' on ' + money(r.gross, 0) + ' gross');
    put(root, 'tiles',
      '<div class="tile"><span>Federal tax</span><b>' + money(r.federal / r.periods, 2) + '</b></div>' +
      '<div class="tile"><span>FICA</span><b>' + money((r.socialSecurity + r.medicare) / r.periods, 2) + '</b></div>' +
      '<div class="tile"><span>State + local</span><b>' + money((r.stateTax + r.local + r.statePayrollTotal) / r.periods, 2) + '</b></div>' +
      '<div class="tile"><span>Effective tax rate</span><b>' + pct(r.effectiveRate) + '</b></div>' +
      '<div class="tile"><span>Federal bracket</span><b>' + pct(r.federalMarginal, 0) + '</b></div>' +
      '<div class="tile"><span>Monthly take-home</span><b>' + money(r.net / 12, 0) + '</b></div>');
    put(root, 'breakdown', breakdownHTML(r));
    put(root, 'detail', detailRows(r));
    put(root, 'w4', w4HTML(o));
  };

  // W-4 helper: the boxes to fill in on Form W-4 so withholding matches this estimate
  function w4HTML(o) {
    var w = E.w4(o), ob = w.obbba, per = PERSHORT[o.periods] ? PERSHORT[o.periods].toLowerCase() : 'per paycheck';
    var parts4b = [];
    if (ob.tips) parts4b.push('tips ' + money(ob.tips, 0));
    if (ob.overtime) parts4b.push('overtime ' + money(ob.overtime, 0));
    if (ob.car) parts4b.push('car loan interest ' + money(ob.car, 0));
    if (ob.senior) parts4b.push('senior deduction ' + money(ob.senior, 0));
    if (ob.addStd) parts4b.push('extra 65+ standard deduction ' + money(ob.addStd, 0));
    var rows = [
      ['Step 1(c): filing status', { single: 'Single', married: 'Married filing jointly', hoh: 'Head of household' }[o.status] || o.status],
      ['Step 2: multiple jobs', w.step2 ? 'Leave the box unchecked and use Step 4(c) below on this job only' : 'Nothing (one job)'],
      ['Step 3: dependents', w.step3 ? money(w.step3, 0) + (w.highIncome ? ' (income is above $200,000 / $400,000, so the credit may be reduced)' : '') : '$0'],
      ['Step 4(a): other income', money(w.step4a, 0)],
      ['Step 4(b): deductions', money(w.step4b, 0) + (parts4b.length ? ' (' + parts4b.join(', ') + ')' : '')],
      ['Step 4(c): extra withholding', money(w.step4c, 2) + ' ' + per + (w.step4cJob && Math.abs(w.step4c - w.step4cJob) > 0.005 ? ' (' + money(w.step4cJob, 2) + ' of it covers your other job)' : (w.step4cJob ? ' (covers the tax on your other job)' : ''))]
    ];
    return '<div class="tbl-wrap"><table class="data"><thead><tr><th scope="col">W-4 line</th><th scope="col">Enter</th></tr></thead><tbody>' +
      rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="note">Give the new W-4 to your employer\'s payroll team. The tips, overtime, car loan and senior amounts apply to federal tax only; your state still taxes them in most cases.</p>';
  }

  C.allstates = function (f, root) {
    var salary = val(f, 'amount', 75000), status = val(f, 'status', 'single'), periods = +val(f, 'periods', 26);
    var rows = E.ABBR.map(function (k) { var r = E.paycheck({ salary: salary, state: k, status: status, periods: periods, county: 'Montgomery' }); return r; });
    rows.sort(function (a, b) { return b.net - a.net; });
    var best = rows[0], worst = rows[rows.length - 1], max = best.net;
    roll(root, 'best', best.net, function (x) { return money(x, 0); });
    put(root, 'sub', 'Highest take-home: <b>' + esc(best.stateName) + '</b>. Lowest: <b>' + esc(worst.stateName) + '</b>, ' + money(best.net - worst.net, 0) + ' a year less on the same ' + money(salary, 0) + ' salary.');
    var tb = root.querySelector('tbody[data-o="rows"]');
    if (tb) tb.innerHTML = rows.map(function (r, i) {
      var s = E.STATES[r.state];
      return '<tr><td>' + (i + 1) + '. <a href="/' + s.slug + '-paycheck-calculator/">' + esc(r.stateName) + '</a></td><td>' + money(r.net, 0) + '<span class="meter" style="width:' + Math.max(4, (r.net / max) * 60).toFixed(0) + 'px" aria-hidden="true"></span></td><td>' + money(r.net / periods, 0) +
        '</td><td>' + money(r.stateTax + r.local + r.statePayrollTotal, 0) + '</td><td>' + pct(r.effectiveRate) + '</td></tr>';
    }).join('');
    put(root, 'cap', 'Annual take-home for a ' + status.replace('hoh', 'head of household') + ' filer earning ' + money(salary, 0) + ', paid ' + PERSHORT[periods].toLowerCase() + ', 2026 tax year. Local taxes are included only for Maryland (Montgomery County rate); NYC and other city taxes are not.');
  };

  function offer(f, p) {
    return { salary: val(f, p + 'amount', 0), state: val(f, p + 'state', 'TX'), status: val(f, 'status', 'single'), periods: 12, k401Pct: val(f, 'k401', 0), nyc: val(f, p + 'nyc', false), county: val(f, p + 'county', 'Montgomery'), localRate: val(f, p + 'local', 0) };
  }
  function solveSalary(o, targetNet) { // salary that gives this take-home in o.state (binary search)
    var lo = 0, hi = Math.max(50000, targetNet * 3);
    for (var i = 0; i < 60; i++) { var mid = (lo + hi) / 2; if (E.paycheck(Object.assign({}, o, { salary: mid })).net < targetNet) lo = mid; else hi = mid; }
    return hi;
  }
  C.compare = function (f, root) {
    syncLocal(f, 'a_'); syncLocal(f, 'b_');
    var A = E.paycheck(offer(f, 'a_')), B = E.paycheck(offer(f, 'b_'));
    var colA = val(f, 'a_col', 100) / 100, colB = val(f, 'b_col', 100) / 100;
    var realA = A.net / colA, realB = B.net / colB, diff = realB - realA;
    var win = Math.abs(diff) < 1 ? 0 : (diff > 0 ? 'b' : 'a');
    put(root, 'a', '<div class="tile' + (win === 'a' ? ' winner' : '') + '"><span>Offer A · ' + esc(A.stateName) + '</span><b>' + money(A.net / 12, 0) + '/mo</b><span>' + money(A.net, 0) + ' a year take-home</span></div>');
    put(root, 'b', '<div class="tile' + (win === 'b' ? ' winner' : '') + '"><span>Offer B · ' + esc(B.stateName) + '</span><b>' + money(B.net / 12, 0) + '/mo</b><span>' + money(B.net, 0) + ' a year take-home</span></div>');
    var head = win === 0 ? 'The two offers leave you about the same.' : 'Offer ' + win.toUpperCase() + ' leaves you <b>' + money(Math.abs(diff), 0) + ' a year</b> (' + money(Math.abs(diff) / 12, 0) + ' a month) better off' + (colA !== 1 || colB !== 1 ? ' after cost of living' : '') + '.';
    var need = solveSalary(offer(f, 'b_'), A.net * colB / colA);
    put(root, 'verdict', head + ' To match offer A, offer B would need a salary of about <b>' + money(need, 0) + '</b>.');
    var lines = [['Gross salary', A.gross, B.gross], ['Federal income tax', -A.federal, -B.federal], ['Social Security + Medicare', -(A.socialSecurity + A.medicare), -(B.socialSecurity + B.medicare)],
      ['State income tax', -A.stateTax, -B.stateTax], ['Local tax', -A.local, -B.local], ['State payroll taxes', -A.statePayrollTotal, -B.statePayrollTotal], ['401(k)', -A.k401, -B.k401], ['Take-home pay', A.net, B.net]];
    if (colA !== 1 || colB !== 1) lines.push(['Take-home in today’s purchasing power', realA, realB]);
    put(root, 'table', '<div class="tbl-wrap"><table class="data"><thead><tr><th scope="col">Per year</th><th scope="col">Offer A</th><th scope="col">Offer B</th><th scope="col">B − A</th></tr></thead><tbody>' +
      lines.map(function (l) { return '<tr><td>' + l[0] + '</td><td>' + money(l[1], 0) + '</td><td>' + money(l[2], 0) + '</td><td>' + money(l[2] - l[1], 0) + '</td></tr>'; }).join('') + '</tbody></table></div>');
    put(root, 'bars', breakdownHTML(A, 'Offer A: where each dollar goes') + breakdownHTML(B, 'Offer B: where each dollar goes'));
  };

  C.raise = function (f, root) {
    var o = payInput(f); var mode = val(f, 'mode', 'pct');
    var r = val(f, 'raise', 0) || 0, extra = mode === 'pct' ? o.salary * r / 100 : r;
    var d = E.extraPay(o, extra), infl = (val(f, 'inflation', 0) || 0) / 100;
    roll(root, 'net', d.extraNet / o.periods, function (x) { return money(x, 2); });
    put(root, 'per', 'More take-home per ' + PER[o.periods]);
    put(root, 'sub', 'You keep <b>' + pct(d.keepRate, 0) + '</b> of your ' + money(extra, 0) + ' raise: ' + money(d.extraNet, 0) + ' a year, ' + money(d.extraNet / 12, 0) + ' a month.');
    var realChange = (d.after.net / (1 + infl)) - d.before.net;
    put(root, 'tiles',
      '<div class="tile"><span>Raise (gross)</span><b>' + money(extra, 0) + '</b></div>' +
      '<div class="tile"><span>Extra taxes</span><b class="neg">' + money(d.extraTax, 0) + '</b></div>' +
      '<div class="tile"><span>New take-home / yr</span><b>' + money(d.after.net, 0) + '</b></div>' +
      '<div class="tile"><span>After ' + (infl * 100).toFixed(1) + '% inflation</span><b class="' + (realChange >= 0 ? 'pos' : 'neg') + '">' + money(realChange, 0) + '</b></div>');
    var g = extra || 1, parts2 = [['You keep', d.extraNet, 1], ['Federal income tax', d.after.federal - d.before.federal, 2], ['Social Security + Medicare', (d.after.socialSecurity + d.after.medicare) - (d.before.socialSecurity + d.before.medicare), 3],
      ['State + local tax', (d.after.stateTax + d.after.local + d.after.statePayrollTotal) - (d.before.stateTax + d.before.local + d.before.statePayrollTotal), 4], ['401(k)', d.after.k401 - d.before.k401, 5]].filter(function (p) { return p[1] > 0.01; });
    put(root, 'breakdown', '<div class="bar" role="img" aria-label="Where the raise goes">' + parts2.map(function (p) { return '<i class="c' + p[2] + '" style="flex-grow:' + (p[1] / g).toFixed(4) + '"></i>'; }).join('') + '</div>' +
      '<table class="legend"><tbody>' + parts2.map(function (p) { return '<tr><td><span class="sw c' + p[2] + '"></span>' + p[0] + '</td><td>' + money(p[1], 0) + '</td><td class="cents">' + Math.round(p[1] / g * 100) + '¢</td></tr>'; }).join('') +
      '<tr><td>Raise</td><td>' + money(extra, 0) + '</td><td>100¢</td></tr></tbody></table>' +
      '<p class="note">' + (realChange < 0 ? 'Prices rising ' + (infl * 100).toFixed(1) + '% would more than cancel this raise: your take-home buys less than it did last year.' : 'After ' + (infl * 100).toFixed(1) + '% inflation your take-home still grows in real terms.') + '</p>');
  };

  C.increase = function (f, root) {
    var oldS = val(f, 'old', 0) || 0, mode = val(f, 'mode', 'new'), newS;
    f.querySelectorAll('[data-mode]').forEach(function (x) { x.hidden = x.getAttribute('data-mode') !== mode; });
    if (mode === 'new') newS = val(f, 'new', 0) || 0; else if (mode === 'pct') newS = oldS * (1 + (val(f, 'pct', 0) || 0) / 100); else newS = oldS + (val(f, 'amt', 0) || 0);
    var inc = newS - oldS, p = oldS ? inc / oldS : 0;
    roll(root, 'pct', p * 100, function (x) { return x.toFixed(2) + '%'; });
    put(root, 'sub', 'From ' + money(oldS, 0) + ' to <b>' + money(newS, 0) + '</b>: ' + (inc >= 0 ? 'an increase' : 'a decrease') + ' of ' + money(Math.abs(inc), 0) + ' a year.');
    put(root, 'tiles', ['Year', 'Month', 'Every 2 weeks', 'Week', 'Hour (2,080 h)'].map(function (lab, i) { var dv = [1, 12, 26, 52, 2080][i]; return '<div class="tile"><span>' + lab + '</span><b>' + money(inc / dv, i > 2 ? 2 : 0) + '</b></div>'; }).join(''));
  };

  C.bonus = function (f, root) {
    var o = payInput(f), amt = val(f, 'bonus', 0) || 0, b = E.bonus(o, amt, val(f, 'ytd', 0));
    roll(root, 'net', b.netCheck, function (x) { return money(x, 0); });
    put(root, 'per', 'Bonus after withholding');
    put(root, 'sub', 'Your ' + money(amt, 0) + ' bonus is withheld at about <b>' + pct(amt ? (amt - b.netCheck) / amt : 0, 1) + '</b> in total.');
    put(root, 'tiles',
      '<div class="tile"><span>Federal withheld (22% flat)</span><b>' + money(b.fedWithheld, 0) + '</b></div>' +
      '<div class="tile"><span>Social Security + Medicare</span><b>' + money(b.ss + b.medicare, 0) + '</b></div>' +
      '<div class="tile"><span>State + local</span><b>' + money(b.state, 0) + '</b></div>' +
      (b.k401 ? '<div class="tile"><span>401(k)</span><b>' + money(b.k401, 0) + '</b></div>' : '') +
      '<div class="tile"><span>Federal tax you really owe on it</span><b>' + money(b.fedOwed, 0) + '</b></div>');
    var diff = b.refundEffect;
    put(root, 'verdict', Math.abs(diff) < 5 ? 'The 22% withholding is close to the tax you will really owe on this bonus.' :
      diff > 0 ? 'Withholding takes about <b>' + money(diff, 0) + ' more</b> federal tax than the bonus really costs you at your ' + pct(E.paycheck(o).federalMarginal, 0) + ' bracket. You get that back as a bigger refund (or a smaller bill) when you file.' :
      'Your top federal bracket is above 22%, so withholding is about <b>' + money(-diff, 0) + ' short</b>. Expect to owe that when you file, or raise your W-4 extra withholding.');
  };

  C.s2h = function (f, root) {
    var s = val(f, 'amount', 0) || 0, h = val(f, 'hours', 40) || 1, w = val(f, 'weeks', 52) || 1;
    var hr = s / (h * w); roll(root, 'big', hr, function (x) { return money(x, 2); });
    put(root, 'sub', money(s, 0) + ' a year at ' + h + ' hours a week for ' + w + ' paid weeks');
    put(root, 'tiles', [['Hourly', hr, 2], ['Daily (' + (h / 5).toFixed(1) + ' h)', hr * h / 5, 2], ['Weekly', hr * h, 0], ['Biweekly', s / 26, 0], ['Semi-monthly', s / 24, 0], ['Monthly', s / 12, 0]].map(function (t) { return '<div class="tile"><span>' + t[0] + '</span><b>' + money(t[1], t[2]) + '</b></div>'; }).join(''));
  };
  C.h2s = function (f, root) {
    var r = val(f, 'amount', 0) || 0, h = val(f, 'hours', 40) || 0, w = val(f, 'weeks', 52) || 0, ot = val(f, 'ot', 0) || 0;
    var yr = r * (h + ot * 1.5) * w; roll(root, 'big', yr, function (x) { return money(x, 0); });
    put(root, 'sub', money(r, 2) + ' an hour, ' + h + ' h/week' + (ot ? ' + ' + ot + ' overtime hours at 1.5×' : '') + ', ' + w + ' weeks a year');
    put(root, 'tiles', [['Monthly', yr / 12, 0], ['Semi-monthly', yr / 24, 0], ['Biweekly', yr / 26, 0], ['Weekly', yr / 52, 0], ['Daily', yr / (w * 5 || 1), 0]].map(function (t) { return '<div class="tile"><span>' + t[0] + '</span><b>' + money(t[1], t[2]) + '</b></div>'; }).join(''));
  };
  C.annual = function (f, root) {
    var a = val(f, 'amount', 0) || 0, fr = val(f, 'freq', 'hourly'), h = val(f, 'hours', 40) || 0;
    f.querySelectorAll('[data-hourly]').forEach(function (x) { x.hidden = !(fr === 'hourly' || fr === 'daily'); });
    var mult = { hourly: h * 52, daily: 260, weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12, quarterly: 4 }[fr] || 1;
    var yr = a * mult; roll(root, 'big', yr, function (x) { return money(x, 0); });
    put(root, 'sub', money(a, 2) + ' ' + fr.replace('semimonthly', 'twice a month') + ' × ' + mult.toLocaleString() + ' = ' + money(yr, 0) + ' gross annual income');
    put(root, 'tiles', [['Monthly', yr / 12], ['Biweekly', yr / 26], ['Weekly', yr / 52], ['Hourly (2,080 h)', yr / 2080]].map(function (t) { return '<div class="tile"><span>' + t[0] + '</span><b>' + money(t[1], 2) + '</b></div>'; }).join(''));
  };
  C.overtime = function (f, root) {
    var r = val(f, 'rate', 0) || 0, reg = val(f, 'reg', 40) || 0, ot = val(f, 'ot', 0) || 0, m = +val(f, 'mult', 1.5), weeks = val(f, 'weeks', 50) || 0, status = val(f, 'status', 'single');
    var otPay = r * m * ot, total = r * reg + otPay;
    roll(root, 'big', total, function (x) { return money(x, 2); });
    put(root, 'sub', money(r * reg, 2) + ' regular + <b>' + money(otPay, 2) + '</b> overtime (' + ot + ' h at ' + money(r * m, 2) + ') for the week');
    var premium = r * (m - 1) * ot * weeks, cap = status === 'married' ? 25000 : 12500;
    put(root, 'tiles', '<div class="tile"><span>Overtime rate</span><b>' + money(r * m, 2) + '/h</b></div><div class="tile"><span>Overtime pay per year</span><b>' + money(otPay * weeks, 0) + '</b></div>' +
      '<div class="tile"><span>Yearly gross at this pace</span><b>' + money(total * weeks, 0) + '</b></div><div class="tile"><span>Est. overtime deduction</span><b>' + money(Math.min(premium, cap), 0) + '</b></div>');
    put(root, 'verdict', 'Under the 2025 federal law (One Big Beautiful Bill Act) you can deduct the "half" part of time-and-a-half overtime on your federal return, up to ' + money(cap, 0) + ' (' + (status === 'married' ? 'joint' : 'single') + ') for 2025 to 2028. At this pace that portion is about ' + money(premium, 0) + ' a year. It phases out above $150,000 of income ($300,000 joint) and does not lower Social Security, Medicare or most state taxes.');
  };
  C.tah = function (f, root) {
    var r = val(f, 'rate', 0) || 0, h = val(f, 'ot', 0) || 0;
    roll(root, 'big', r * 1.5, function (x) { return money(x, 2); });
    put(root, 'sub', 'Time and a half on ' + money(r, 2) + '/hour. ' + h + ' overtime hours pay <b>' + money(r * 1.5 * h, 2) + '</b>.');
    put(root, 'tiles', [['Time and a half', r * 1.5], ['Double time', r * 2], ['Double time and a half', r * 2.5], ['Extra over straight time', r * .5 * h]].map(function (t) { return '<div class="tile"><span>' + t[0] + '</span><b>' + money(t[1], 2) + '</b></div>'; }).join(''));
  };
  C.se = function (f, root) {
    var p = val(f, 'profit', 0) || 0, w2 = val(f, 'w2', 0) || 0, status = val(f, 'status', 'single');
    var s = E.selfEmployment(p, { w2Wages: w2, status: status });
    roll(root, 'big', s.seTax, function (x) { return money(x, 0); });
    put(root, 'sub', 'Self-employment tax on ' + money(p, 0) + ' net profit: ' + pct(p ? s.seTax / p : 0) + ' of profit');
    put(root, 'tiles', '<div class="tile"><span>Taxable SE earnings (92.35%)</span><b>' + money(s.base, 0) + '</b></div><div class="tile"><span>Social Security (12.4%)</span><b>' + money(s.ss, 0) + '</b></div>' +
      '<div class="tile"><span>Medicare (2.9%+)</span><b>' + money(s.medicare, 0) + '</b></div><div class="tile"><span>Deductible half</span><b>' + money(s.deduction, 0) + '</b></div><div class="tile"><span>Per quarter (SE tax only)</span><b>' + money(s.seTax / 4, 0) + '</b></div>');
  };
  C.pto = function (f, root) {
    var days = val(f, 'days', 15) || 0, hpd = val(f, 'hpd', 8) || 0, periods = +val(f, 'periods', 26), hpw = val(f, 'hpw', 40) || 1, rate = val(f, 'rate', 0) || 0, used = val(f, 'used', 0) || 0;
    var hrs = days * hpd, worked = hpw * 52;
    roll(root, 'big', hrs / periods, function (x) { return x.toFixed(2) + ' h'; });
    put(root, 'sub', hrs + ' PTO hours a year, accrued ' + PERSHORT[periods].toLowerCase());
    put(root, 'tiles', '<div class="tile"><span>Per hour worked</span><b>' + (hrs / worked).toFixed(4) + ' h</b></div><div class="tile"><span>Per month</span><b>' + (hrs / 12).toFixed(2) + ' h</b></div>' +
      '<div class="tile"><span>Balance left</span><b>' + Math.max(0, hrs - used * hpd).toFixed(1) + ' h</b></div>' + (rate ? '<div class="tile"><span>Value of a full year</span><b>' + money(hrs * rate, 0) + '</b></div>' : ''));
  };
  C.coast = function (f, root) {
    var age = val(f, 'age', 30), ret = val(f, 'retire', 65), have = val(f, 'have', 0) || 0, spend = val(f, 'spend', 0) || 0, swr = (val(f, 'swr', 4) || 4) / 100, g = (val(f, 'growth', 5) || 0) / 100;
    var target = spend / swr, yrs = Math.max(0, ret - age), coast = target / Math.pow(1 + g, yrs), grown = have * Math.pow(1 + g, yrs);
    roll(root, 'big', coast, function (x) { return money(x, 0); });
    put(root, 'sub', have >= coast ? 'You have reached Coast FIRE. With no more saving, ' + money(have, 0) + ' grows to about <b>' + money(grown, 0) + '</b> by age ' + ret + '.' : 'You need ' + money(coast - have, 0) + ' more invested today to coast to ' + money(target, 0) + ' by age ' + ret + '.');
    var yc = have > 0 && g > 0 ? Math.log(target / have) / Math.log(1 + g) : NaN;
    put(root, 'tiles', '<div class="tile"><span>FIRE number</span><b>' + money(target, 0) + '</b></div><div class="tile"><span>Coast FIRE number today</span><b>' + money(coast, 0) + '</b></div><div class="tile"><span>Your money at ' + ret + '</span><b>' + money(grown, 0) + '</b></div>' +
      '<div class="tile"><span>Coast-only age to FIRE</span><b>' + (isFinite(yc) ? Math.ceil(age + yc) : '–') + '</b></div>');
  };
  C.fire = function (f, root) {
    var spend = val(f, 'spend', 0) || 0, have = val(f, 'have', 0) || 0, save = val(f, 'save', 0) || 0, g = (val(f, 'growth', 5) || 0) / 100, swr = (val(f, 'swr', 4) || 4) / 100, age = val(f, 'age', 30);
    var target = spend / swr, bal = have, y = 0;
    while (bal < target && y < 80) { bal = bal * (1 + g) + save; y++; }
    roll(root, 'big', target, function (x) { return money(x, 0); });
    put(root, 'sub', y >= 80 ? 'At this savings rate you do not reach your FIRE number within 80 years.' : 'Saving ' + money(save, 0) + ' a year, you reach it in about <b>' + y + ' years</b>' + (age ? ' (age ' + (age + y) + ')' : '') + '.');
    put(root, 'tiles', '<div class="tile"><span>FIRE number (' + (swr * 100).toFixed(1) + '% rule)</span><b>' + money(target, 0) + '</b></div><div class="tile"><span>Lean FIRE (70%)</span><b>' + money(target * .7, 0) + '</b></div><div class="tile"><span>Fat FIRE (150%)</span><b>' + money(target * 1.5, 0) + '</b></div><div class="tile"><span>Years to FIRE</span><b>' + (y >= 80 ? '80+' : y) + '</b></div>');
  };
  C.cd = function (f, root) {
    var p = val(f, 'deposit', 0) || 0, apy = (val(f, 'apy', 0) || 0) / 100, m = val(f, 'months', 12) || 0;
    var end = p * Math.pow(1 + apy, m / 12);
    roll(root, 'big', end, function (x) { return money(x, 2); });
    put(root, 'sub', 'Interest earned: <b>' + money(end - p, 2) + '</b> over ' + m + ' months at ' + (apy * 100).toFixed(2) + '% APY');
    var tax = (val(f, 'taxrate', 0) || 0) / 100;
    put(root, 'tiles', '<div class="tile"><span>Interest</span><b>' + money(end - p, 2) + '</b></div><div class="tile"><span>Monthly interest (avg)</span><b>' + money((end - p) / (m || 1), 2) + '</b></div><div class="tile"><span>Tax on interest</span><b>' + money((end - p) * tax, 2) + '</b></div><div class="tile"><span>After-tax interest</span><b>' + money((end - p) * (1 - tax), 2) + '</b></div>');
  };
  C.mm = function (f, root) {
    var p = val(f, 'deposit', 0) || 0, add = val(f, 'monthly', 0) || 0, apy = (val(f, 'apy', 0) || 0) / 100, yrs = val(f, 'years', 5) || 0;
    var mr = Math.pow(1 + apy, 1 / 12) - 1, bal = p, n = Math.round(yrs * 12);
    for (var i = 0; i < n; i++) bal = bal * (1 + mr) + add;
    var paid = p + add * n;
    roll(root, 'big', bal, function (x) { return money(x, 0); });
    put(root, 'sub', 'You put in ' + money(paid, 0) + ' and earn <b>' + money(bal - paid, 0) + '</b> in interest over ' + yrs + ' years.');
    put(root, 'tiles', '<div class="tile"><span>Interest earned</span><b>' + money(bal - paid, 0) + '</b></div><div class="tile"><span>Interest in year 1</span><b>' + money(p * apy + add * 12 * apy / 2, 0) + '</b></div><div class="tile"><span>Monthly rate</span><b>' + (mr * 100).toFixed(3) + '%</b></div>');
  };
  C.snowball = function (f, root) {
    var debts = []; for (var i = 1; i <= 5; i++) { var b = val(f, 'b' + i, 0) || 0; if (b > 0) debts.push({ name: val(f, 'n' + i, 'Debt ' + i), bal: b, apr: (val(f, 'r' + i, 0) || 0) / 100, min: val(f, 'm' + i, 0) || 0 }); }
    var extra = val(f, 'extra', 0) || 0;
    function run(order) {
      var d = debts.map(function (x) { return Object.assign({}, x); }).sort(order), month = 0, interest = 0, done = [];
      var budget = d.reduce(function (a, x) { return a + x.min; }, 0) + extra;
      while (d.some(function (x) { return x.bal > 0.005; }) && month < 600) {
        month++;
        d.forEach(function (x) { if (x.bal > 0) { var it = x.bal * x.apr / 12; interest += it; x.bal += it; } });
        var left = budget;
        d.forEach(function (x) { if (x.bal > 0) { var p = Math.min(x.min, x.bal); x.bal -= p; left -= p; } });
        for (var j = 0; j < d.length && left > 0; j++) if (d[j].bal > 0) { var q = Math.min(left, d[j].bal); d[j].bal -= q; left -= q; }
        d.forEach(function (x) { if (x.bal <= 0.005 && !x.paidAt) { x.paidAt = month; done.push(x); } });
      }
      return { months: month, interest: interest, order: done };
    }
    if (!debts.length) { put(root, 'sub', 'Add at least one debt.'); return; }
    var sb = run(function (a, b) { return a.bal - b.bal; }), av = run(function (a, b) { return b.apr - a.apr; });
    var stuck = sb.months >= 600;
    roll(root, 'big', sb.months, function (x) { return Math.round(x) + ' months'; });
    put(root, 'sub', stuck ? 'Your payments do not cover the interest. Raise the monthly amount.' : 'Debt-free in about <b>' + Math.floor(sb.months / 12) + ' years ' + (sb.months % 12) + ' months</b> with the snowball, paying ' + money(sb.interest, 0) + ' in interest.');
    put(root, 'tiles', '<div class="tile"><span>Snowball interest</span><b>' + money(sb.interest, 0) + '</b></div><div class="tile"><span>Avalanche interest</span><b>' + money(av.interest, 0) + '</b></div><div class="tile"><span>Avalanche saves</span><b>' + money(sb.interest - av.interest, 0) + '</b></div><div class="tile"><span>Avalanche time</span><b>' + av.months + ' mo</b></div>');
    put(root, 'verdict', 'Snowball payoff order: ' + sb.order.map(function (x) { return esc(x.name) + ' (month ' + x.paidAt + ')'; }).join(', ') + '.');
  };

  // ---------- new tools: income tax, 401(k), commission, budget, marriage
  function tbl(head, rows) {
    return '<div class="tbl-wrap"><table class="data"><thead><tr>' + head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td>' + (i ? c : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function tile(label, v) { return '<div class="tile"><span>' + esc(label) + '</span><b>' + v + '</b></div>'; }

  C.incometax = function (f, root) {
    var o = { status: val(f, 'status', 'single'), state: val(f, 'state', 'CA'), wages: val(f, 'wages', 0) || 0, fedWithheld: val(f, 'fedw', 0) || 0, stateWithheld: val(f, 'stw', 0) || 0,
      kids: val(f, 'kids', 0) || 0, otherDeps: val(f, 'deps', 0) || 0, otherIncome: val(f, 'other', 0) || 0, seIncome: val(f, 'se', 0) || 0, estPaid: val(f, 'est', 0) || 0,
      itemized: val(f, 'itemized', 0) || 0, tips: val(f, 'tips', 0) || 0, otPremium: val(f, 'otprem', 0) || 0, carInterest: val(f, 'car', 0) || 0, age65: +val(f, 'age65', 0) || 0 };
    var t = E.incomeTax(o);
    put(root, 'per', t.fedRefund >= 0 ? 'Estimated federal refund' : 'Estimated federal tax you owe');
    roll(root, 'big', Math.abs(t.fedRefund), function (x) { return money(x, 0); });
    put(root, 'sub', esc(t.stateName) + ': ' + (t.stateRefund >= 0 ? 'refund of about <b>' + money(t.stateRefund, 0) + '</b>' : 'you owe about <b>' + money(-t.stateRefund, 0) + '</b>') + '. Total income tax ' + money(t.fedTotal + t.stateTax, 0) + ', an effective rate of ' + pct(t.effective) + '.');
    put(root, 'tiles', tile('Federal tax owed', money(t.fedTotal, 0)) + tile('State + local tax', money(t.stateTax, 0)) + tile('Federal bracket', pct(t.marginal, 0)) + tile('Taxable income', money(t.taxable, 0)));
    var ob = t.obbba, rows = [['Total income', money(t.income, 0)], ['Adjusted gross income', money(t.agi, 0)], ['Deductions (standard or itemized + new 2026 deductions)', money(t.deduction, 0)]];
    if (ob.total) rows.push(['  of which tips / overtime / car loan / 65+', money(ob.total, 0)]);
    rows.push(['Taxable income', money(t.taxable, 0)], ['Income tax before credits', money(t.fedIncomeTax, 0)], ['Credits used', '−' + money(t.credits, 0)]);
    if (t.actc) rows.push(['Refundable child tax credit', '−' + money(t.actc, 0)]);
    if (t.seTax) rows.push(['Self-employment tax', money(t.seTax, 0)]);
    rows.push(['Total federal tax', '<b>' + money(t.fedTotal, 0) + '</b>'], ['Withheld and paid', money(o.fedWithheld + o.estPaid, 0)], [t.fedRefund >= 0 ? 'Federal refund' : 'Federal balance due', '<b>' + money(Math.abs(t.fedRefund), 0) + '</b>']);
    put(root, 'table', tbl(['Federal return (simplified 1040)', 'Amount'], rows));
  };

  C.k401 = function (f, root) {
    var o = payInput(f), pctC = val(f, 'k401', 0) || 0;
    var a = E.paycheck(Object.assign({}, o, { k401Pct: 0 })), b = E.paycheck(o);
    var cost = (a.net - b.net) / b.periods, contrib = b.k401;
    var matchRate = (val(f, 'match', 0) || 0) / 100, upto = (val(f, 'upto', 0) || 0) / 100;
    var match = o.salary * Math.min(pctC / 100, upto) * matchRate;
    var age = val(f, 'age', 30) || 30, ret = val(f, 'retire', 65) || 65, bal = val(f, 'bal', 0) || 0, r = (val(f, 'ret', 7) || 0) / 100, g = (val(f, 'raise', 3) || 0) / 100;
    var sal = o.salary, total = 0;
    for (var y = age; y < ret; y++) {
      var lim = E.FED.k401Limit + (y >= 60 && y <= 63 ? E.FED.k401CatchUp6063 : (y >= 50 ? E.FED.k401CatchUp : 0));
      var c = Math.min(sal * pctC / 100, lim), m = sal * Math.min(pctC / 100, upto) * matchRate;
      bal = bal * (1 + r) + c + m; total += c + m; sal *= 1 + g;
    }
    roll(root, 'big', cost, function (x) { return money(x, 2); });
    put(root, 'sub', 'You save <b>' + money(contrib / b.periods, 2) + '</b> per paycheck, but take-home drops by only ' + money(cost, 2) + ': taxes cover the other ' + money(contrib / b.periods - cost, 2) + '.');
    put(root, 'tiles', tile('Your contribution / yr', money(contrib, 0)) + tile('Employer match / yr', money(match, 0)) + tile('Tax saved / yr', money(contrib - (a.net - b.net), 0)) + tile('Balance at ' + ret, money(bal, 0)));
    put(root, 'verdict', pctC < upto * 100 && matchRate > 0 ? 'You are leaving match money on the table: contributing ' + (upto * 100) + '% would add ' + money(o.salary * (upto - pctC / 100) * matchRate, 0) + ' a year from your employer.' :
      'Projection: ' + money(total, 0) + ' contributed by you and your employer over ' + Math.max(0, ret - age) + ' years, growing to about ' + money(bal, 0) + ' at ' + pct(r, 1) + ' a year (future dollars, before tax on withdrawal).');
  };

  C.commission = function (f, root) {
    var mode = val(f, 'mode', 'tier');
    f.querySelectorAll('[data-mode]').forEach(function (x) { x.hidden = x.getAttribute('data-mode') !== mode; });
    var s = val(f, 'sales', 0) || 0, c = 0, parts = [];
    if (mode === 'flat') { c = s * (val(f, 'rate', 0) || 0) / 100; parts.push(['All sales', s, val(f, 'rate', 0), c]); }
    else {
      var t1 = val(f, 't1', 0) || 0, t2 = Math.max(t1, val(f, 't2', 0) || 0), r1 = (val(f, 'r1', 0) || 0) / 100, r2 = (val(f, 'r2', 0) || 0) / 100, r3 = (val(f, 'r3', 0) || 0) / 100;
      var a = Math.min(s, t1), b = Math.max(0, Math.min(s, t2) - t1), d = Math.max(0, s - t2);
      parts = [['Up to ' + money(t1, 0), a, r1 * 100, a * r1], [money(t1, 0) + ' to ' + money(t2, 0), b, r2 * 100, b * r2], ['Above ' + money(t2, 0), d, r3 * 100, d * r3]];
      c = a * r1 + b * r2 + d * r3;
    }
    var o = { salary: val(f, 'amount', 0) || 0, state: val(f, 'state', 'TX'), status: val(f, 'status', 'single'), periods: 26 };
    var bo = E.bonus(o, c, 0);
    roll(root, 'big', bo.netCheck, function (x) { return money(x, 0); });
    put(root, 'sub', 'Commission earned: <b>' + money(c, 2) + '</b> (' + pct(s ? c / s : 0, 2) + ' of sales). Total pay for the year with your base: ' + money(o.salary + c, 0) + '.');
    put(root, 'tiles', tile('Federal withheld (22%)', money(bo.fedWithheld, 0)) + tile('Social Security + Medicare', money(bo.ss + bo.medicare, 0)) + tile('State + local', money(bo.state, 0)) + tile('Federal tax really owed', money(bo.fedOwed, 0)));
    put(root, 'verdict', tbl(['Tier', 'Sales', 'Rate', 'Commission'], parts.map(function (p) { return [p[0], money(p[1], 0), (+p[2]).toFixed(2) + '%', money(p[3], 2)]; })) +
      (Math.abs(bo.refundEffect) > 5 ? (bo.refundEffect > 0 ? 'Withholding takes about ' + money(bo.refundEffect, 0) + ' more federal tax than you owe on this commission; it comes back at tax time.' : 'Your bracket is above 22%, so expect about ' + money(-bo.refundEffect, 0) + ' more federal tax when you file.') : ''));
  };

  C.budget = function (f, root) {
    var o = payInput(f), r = E.paycheck(o), m = r.net / 12, g = { n: 0, w: 0, s: 0 };
    f.querySelectorAll('[data-g]').forEach(function (box) { var i = box.querySelector('input'); g[box.getAttribute('data-g')] += parseFloat(i.value) || 0; });
    var spent = g.n + g.w + g.s, left = m - spent, rent = val(f, 'rent', 0) || 0;
    roll(root, 'big', left, function (x) { return money(x, 0); });
    put(root, 'sub', 'Take-home in ' + esc(r.stateName) + ': <b>' + money(m, 0) + ' a month</b> after ' + money((r.totalTax) / 12, 0) + ' of tax. ' + (left < 0 ? 'You are spending ' + money(-left, 0) + ' more than you earn.' : 'Rent takes ' + pct(m ? rent / m : 0, 0) + ' of take-home.'));
    put(root, 'tiles', tile('Needs (target 50%)', pct(m ? g.n / m : 0, 0)) + tile('Wants (target 30%)', pct(m ? g.w / m : 0, 0)) + tile('Savings (target 20%)', pct(m ? (g.s + Math.max(0, left)) / m : 0, 0)));
    put(root, 'table', tbl(['Group', 'You spend', '50/30/20 target', 'Difference'], [['Needs', money(g.n, 0), money(m * .5, 0), money(m * .5 - g.n, 0)], ['Wants', money(g.w, 0), money(m * .3, 0), money(m * .3 - g.w, 0)], ['Savings + extra debt', money(g.s, 0), money(m * .2, 0), money(m * .2 - g.s, 0)]]));
  };

  C.marriage = function (f, root) {
    var m = E.marriage({ a: val(f, 'a', 0) || 0, b: val(f, 'b', 0) || 0, state: val(f, 'state', 'CA'), kids: val(f, 'kids', 0) || 0 });
    var bonus = -m.penalty;
    put(root, 'per', Math.abs(bonus) < 1 ? 'No marriage penalty or bonus' : bonus > 0 ? 'Marriage bonus per year' : 'Marriage penalty per year');
    roll(root, 'big', Math.abs(bonus), function (x) { return money(x, 0); });
    var best = m.joint.total <= m.mfs.total ? 'jointly' : 'separately';
    put(root, 'sub', 'Filing ' + best + ' is cheapest for you. Married filing separately costs ' + money(m.mfs.total - m.joint.total, 0) + ' more than jointly.');
    put(root, 'table', tbl(['Income tax per year', 'Two single returns', 'Married, jointly', 'Married, separately'], [
      ['Federal', money(m.single.fed, 0), money(m.joint.fed, 0), money(m.mfs.fed, 0)], [esc(m.stateName), money(m.single.state, 0), money(m.joint.state, 0), money(m.mfs.state, 0)],
      ['Total', '<b>' + money(m.single.total, 0) + '</b>', '<b>' + money(m.joint.total, 0) + '</b>', '<b>' + money(m.mfs.total, 0) + '</b>']]));
  };

  // ---------- shareable results: inputs live in the URL (?amount=80000&state=CA), so any result can be bookmarked or sent
  function formState(f) {
    var o = {};
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name || el.type === 'submit' || el.type === 'button') return;
      if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; return; }
      o[el.name] = el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value;
    });
    return o;
  }
  function applyState(f, q) {
    q.forEach(function (v, k) {
      var el = f.elements[k]; if (!el || k.length > 20) return;
      v = String(v).slice(0, 40);
      if (el.length && !el.tagName) { for (var i = 0; i < el.length; i++) el[i].checked = el[i].value === v; }
      else if (el.type === 'checkbox') el.checked = v === '1';
      else if (el.tagName === 'SELECT') { if (Array.prototype.some.call(el.options, function (op) { return op.value === v; })) el.value = v; }
      else if (el.type === 'number') { if (isFinite(parseFloat(v))) el.value = v; }
      else el.value = v;
    });
  }
  function shareURL(f, defaults) {
    var now = formState(f), q = new URLSearchParams();
    Object.keys(now).forEach(function (k) { if (now[k] !== defaults[k]) q.set(k, now[k]); });
    var s = q.toString();
    return location.pathname + (s ? '?' + s : '');
  }

  // ---------- sortable tables (all-states)
  document.addEventListener('click', function (e) {
    var b = e.target.closest('th button[data-sort]'); if (!b) return;
    var table = b.closest('table'), idx = +b.getAttribute('data-sort'), tb = table.tBodies[0];
    var asc = b.getAttribute('aria-sort') !== 'ascending';
    table.querySelectorAll('th button').forEach(function (x) { x.removeAttribute('aria-sort'); x.closest('th').removeAttribute('aria-sort'); });
    b.closest('th').setAttribute('aria-sort', asc ? 'ascending' : 'descending'); b.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
    var rows = Array.prototype.slice.call(tb.rows);
    rows.sort(function (x, y) {
      var a = x.cells[idx].textContent, c = y.cells[idx].textContent;
      var na = parseFloat(a.replace(/[^0-9.\-]/g, '')), nc = parseFloat(c.replace(/[^0-9.\-]/g, ''));
      var r = idx === 0 ? a.replace(/^\d+\.\s*/, '').localeCompare(c.replace(/^\d+\.\s*/, '')) : na - nc;
      return asc ? r : -r;
    });
    rows.forEach(function (r) { tb.appendChild(r); });
  });

  // ---------- wire up every calculator on the page
  var forms = document.querySelectorAll('form[data-calc]');
  forms.forEach(function (f) {
    var fn = C[f.getAttribute('data-calc')], root = f.closest('.calc') || document;
    if (!fn) return;
    var defaults = formState(f), timer;
    if (forms.length === 1 && location.search) {
      applyState(f, new URLSearchParams(location.search));
      var now = formState(f); // open any folded section that holds a value from the link
      f.querySelectorAll('details').forEach(function (d) { d.querySelectorAll('[name]').forEach(function (el) { if (now[el.name] !== defaults[el.name]) d.open = true; }); });
    }
    var outBox = root.querySelector('.out');
    if (outBox && forms.length === 1) {
      var bar = document.createElement('div'); bar.className = 'share';
      bar.innerHTML = '<button type="button" class="btn-ghost">Copy link to this result</button><span class="share-msg" role="status"></span>';
      outBox.appendChild(bar);
      bar.querySelector('button').addEventListener('click', function () {
        var url = location.origin + shareURL(f, defaults), msg = bar.querySelector('.share-msg');
        var done = function () { msg.textContent = 'Link copied'; setTimeout(function () { msg.textContent = ''; }, 2500); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { msg.textContent = url; }); else msg.textContent = url;
      });
    }
    var run = function () {
      try { fn(f, root); } catch (err) { if (window.console) console.warn(err); }
      if (forms.length === 1 && history.replaceState) { clearTimeout(timer); timer = setTimeout(function () { history.replaceState(null, '', shareURL(f, defaults)); }, 400); }
    };
    f.addEventListener('input', run); f.addEventListener('change', run);
    f.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    run();
  });
})();
