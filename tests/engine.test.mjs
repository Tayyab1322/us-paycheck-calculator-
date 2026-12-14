// Hand-worked checks for the tax engine (2026 figures). Run: node tests/engine.test.mjs
import '../src/engine.js';
const E = globalThis.PayEngine;
let fail = 0;
const near = (name, got, want, tol = 0.51) => { const ok = Math.abs(got - want) <= tol; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${got.toFixed(2)}, want ${want.toFixed(2)}`); };

// 1. Federal, single, $60,000: taxable 43,900 -> 10% x 12,400 + 12% x 31,500 = 1,240 + 3,780 = 5,020
near('federal single 60k', E.federalTax(60000, { status: 'single' }).tax, 5020);
// 2. Federal, married, $120,000: taxable 87,800 -> 2,480 + 12% x 63,000 = 2,480 + 7,560 = 10,040
near('federal married 120k', E.federalTax(120000, { status: 'married' }).tax, 10040);
// 3. Federal HoH $80,000 with 2 kids: taxable 55,850 -> 1,770 + 12% x 49,750 (=5,970) + 22% x 0 ... 55,850 < 67,450 so 1,770 + 12% x 38,150 = 1,770 + 4,578 = 6,348; minus 4,400 = 1,948
near('federal hoh 80k 2 kids', E.federalTax(80000, { status: 'hoh', kids: 2 }).tax, 1948);
// 4. FICA at $200,000 single: SS 184,500 x 6.2% = 11,439; Medicare 200,000 x 1.45% = 2,900
const p200 = E.paycheck({ salary: 200000, state: 'TX', status: 'single' });
near('social security capped', p200.socialSecurity, 11439);
near('medicare 200k', p200.medicare, 2900);
// 5. Additional Medicare at $250,000: 250,000 x 1.45% + 50,000 x 0.9% = 3,625 + 450 = 4,075
near('additional medicare', E.paycheck({ salary: 250000, state: 'TX' }).medicare, 4075);
// 6. Texas $60,000 single: net = 60,000 - 5,020 - 3,720 - 870 = 50,390
near('texas 60k net', E.paycheck({ salary: 60000, state: 'TX', status: 'single' }).net, 50390);
// 7. Illinois $60,000 single: (60,000 - 2,925) x 4.95% = 2,825.21
near('illinois 60k state', E.paycheck({ salary: 60000, state: 'IL' }).stateTax, 2825.21);
// 8. Pennsylvania: 401(k) still taxed. $60,000 with 6% 401k -> PA tax 60,000 x 3.07% = 1,842
near('PA taxes 401k', E.paycheck({ salary: 60000, state: 'PA', k401Pct: 6 }).stateTax, 1842);
// 9. California $100,000 single: taxable 94,460.
//    1% x 11,079 = 110.79; 2% x 15,185 = 303.70; 4% x 15,188 = 607.52; 6% x 16,090 = 965.40; 8% x 15,182 = 1,214.56; 9.3% x 21,736 = 2,021.45
//    = 5,223.42 - 153 credit = 5,070.42; SDI 1.3% = 1,300
const ca = E.paycheck({ salary: 100000, state: 'CA' });
near('california 100k state', ca.stateTax, 5070.42, 1);
near('california SDI', ca.statePayrollTotal, 1300);
// 10. New York $75,000 single, NYC resident: NY taxable 67,000.
//     3.9% x 8,500 = 331.5; 4.4% x 3,200 = 140.8; 5.15% x 2,200 = 113.3; 5.4% x 53,100 = 2,867.4 -> 3,453.0
//     NYC: 3.078% x 12,000 = 369.36; 3.762% x 13,000 = 489.06; 3.819% x 25,000 = 954.75; 3.876% x 17,000 = 658.92 -> 2,472.09
const ny = E.paycheck({ salary: 75000, state: 'NY', nyc: true });
near('new york 75k state', ny.stateTax, 3453.0, 1);
near('nyc 75k local', ny.local, 2472.09, 1);
// 11. NY PFL capped at $411.91 and SDI at $31.20 for $150,000
near('NY PFL + SDI caps', E.paycheck({ salary: 150000, state: 'NY' }).statePayrollTotal, 411.91 + 31.20, 0.05);
// 12. Ohio $50,000: exemption 2,150 -> taxable 47,850; 2.75% x (47,850 - 26,050) = 599.50
near('ohio 50k', E.paycheck({ salary: 50000, state: 'OH' }).stateTax, 599.5);
// 13. Maryland $80,000 Montgomery: taxable 80,000 - 3,350 - 3,200 = 73,450;
//     state: 20 + 30 + 40 + 4.75% x 70,450 = 3,346.375 -> 3,436.38 ; county 3.2% x 73,450 = 2,350.40
const md = E.paycheck({ salary: 80000, state: 'MD', county: 'Montgomery' });
near('maryland 80k state', md.stateTax, 3436.38);
near('maryland montgomery local', md.local, 2350.40);
// 14. Bonus: $10,000 to a $60k Texas single filer: federal flat 2,200; FICA 765
const bn = E.bonus({ salary: 60000, state: 'TX' }, 10000);
near('bonus federal flat', bn.fedWithheld, 2200);
near('bonus FICA', bn.ss + bn.medicare, 765);
// 15. Self-employment tax on $50,000 profit: 46,175 x 15.3% = 7,064.78
near('SE tax 50k', E.selfEmployment(50000).seTax, 7064.78);
// 16. Every state returns a finite, non-negative result at several incomes and statuses
let bad = 0;
for (const st of E.ABBR) for (const sal of [0, 15000, 52000, 98000, 250000, 1200000]) for (const status of ['single', 'married', 'hoh']) {
  const r = E.paycheck({ salary: sal, state: st, status, kids: 1, k401Pct: 5, health: 2400, localRate: 1, nyc: true, county: 'Howard' });
  if (!isFinite(r.net) || r.stateTax < 0 || r.net > sal + 0.01 || r.local < 0) { bad++; console.log('bad', st, sal, status, r.net, r.stateTax); }
}
if (bad) fail++; console.log(`${bad ? 'FAIL' : 'PASS'}  all ${E.ABBR.length} jurisdictions sane (${E.ABBR.length * 18} cases)`);
// OBBBA deductions (IRS: tips $25,000, overtime $12,500/$25,000, car $10,000, senior $6,000 with 6% phase-out over $75,000)
{
  const ob = E.obbbaDeductions(108000, { status: 'single', tips: 8000, age65: 1 });
  near('senior deduction phases out 6% over $75k', ob.senior, 6000 - 0.06 * 33000);
  near('tips deduction in full under $150k', ob.tips, 8000);
  near('extra 65+ standard deduction (single)', ob.addStd, 2050);
  near('overtime capped at $12,500 single', E.obbbaDeductions(90000, { status: 'single', otPremium: 20000 }).overtime, 12500);
  near('tips phase out $100 per $1,000 over $150k', E.obbbaDeductions(160000, { status: 'single', tips: 5000 }).tips, 4000);
  near('no tips deduction married filing separately', E.obbbaDeductions(60000, { status: 'mfs', tips: 5000 }).tips, 0);
  // tips reduce federal tax by tips x 12% at $50k
  const a = E.paycheck({ salary: 50000, state: 'TX', periods: 26 }), b = E.paycheck({ salary: 42000, tips: 8000, state: 'TX', periods: 26 });
  near('same gross, $8k tips lowers federal tax by $960', a.federal - b.federal, 960);
  near('tips still pay FICA', b.socialSecurity, a.socialSecurity);
}
// income tax return: $80k single = $8,770 (hand check in the teardown), refund = withheld - tax
{ const t = E.incomeTax({ wages: 80000, fedWithheld: 9500, status: 'single', state: 'TX' }); near('income tax $80k single', t.fedTotal, 8770); near('refund', t.fedRefund, 730); }
// second job: combined $100k single vs $60k alone; this job carries the difference
{ const w = E.w4({ salary: 60000, otherJob: 40000, state: 'TX', periods: 26 });
  const tot = E.federalTax(100000, { status: 'single' }).totalTax, alone40 = E.federalTax(40000, { status: 'single' }).totalTax, alone60 = E.federalTax(60000, { status: 'single' }).totalTax;
  near('W-4 Step 4(c) for a second job', w.step4c * 26, tot - alone40 - alone60, 0.6); }
// marriage: equal incomes under the 35% bracket = no federal penalty
{ const m = E.marriage({ a: 90000, b: 90000, state: 'TX' }); near('no federal marriage penalty for equal $90k incomes', m.joint.fed - m.single.fed, 0); }

console.log(fail ? `\n${fail} FAILED` : '\nAll engine checks passed');
process.exit(fail ? 1 : 0);
