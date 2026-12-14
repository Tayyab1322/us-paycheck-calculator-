/* Take Home Pay Atlas tax engine: 2026 federal, FICA, state and local payroll estimates.
   One file, used in two places: the browser (dist/js/engine.js) and the Node build (static tables, worked examples).
   Every figure has a source in SOURCES below and on /methodology/. Reviewed by Tayyab Ali.
   Amounts are annual dollars unless a name says otherwise. */
(function (root) {
  'use strict';

  var TAX_YEAR = 2026;
  var DATA_CHECKED = '2026-12-14';

  // ---------------------------------------------------------------- federal (IRS Rev. Proc. 2025-32, IR-2025-103)
  var FED = {
    std: { single: 16100, married: 32200, hoh: 24150, mfs: 16100 },
    addStd65: { unmarried: 2050, married: 1650 },   // extra standard deduction per person 65+ (Rev. Proc. 2025-32)
    brackets: {
      single:  [[0, .10], [12400, .12], [50400, .22], [105700, .24], [201775, .32], [256225, .35], [640600, .37]],
      married: [[0, .10], [24800, .12], [100800, .22], [211400, .24], [403550, .32], [512450, .35], [768700, .37]],
      hoh:     [[0, .10], [17700, .12], [67450, .22], [105700, .24], [201750, .32], [256200, .35], [640600, .37]],
      mfs:     [[0, .10], [12400, .12], [50400, .22], [105700, .24], [201775, .32], [256225, .35], [384350, .37]]
    },
    // One Big Beautiful Bill Act deductions, tax years 2025-2028 (IRS newsroom, IR-2025-81). Taken on the return or claimed on W-4 Step 4(b).
    obbba: {
      tips: 25000, tipsOT: { s: 150000, m: 300000 }, tipsRate: .1,          // $100 per $1,000 of MAGI over the threshold
      overtime: { s: 12500, m: 25000 },
      car: 10000, carFrom: { s: 100000, m: 200000 }, carRate: .2,           // $200 per $1,000 over
      senior: 6000, seniorFrom: { s: 75000, m: 150000 }, seniorRate: .06    // 6% of MAGI over
    },
    ctcPhase: { s: 200000, m: 400000 }, ctcRefundable: 1700,               // $50 per $1,000 over; refundable part (ACTC) per child
    k401CatchUp: 8000, k401CatchUp6063: 11250,
    ctc: 2200,          // child tax credit per child under 17 (W-4 Step 3)
    otherDep: 500,      // credit for other dependents
    ssRate: .062, ssWageBase: 184500,   // SSA, Oct 2025
    medRate: .0145, addlMedRate: .009, addlMedThreshold: 200000, // employers withhold the extra 0.9% above $200,000 for every filer
    supplemental: .22, supplementalOver1M: .37,
    k401Limit: 24500    // 2026 elective deferral limit (IRS Notice 2025-67)
  };

  // ---------------------------------------------------------------- states
  // b: brackets [[from, rate]...] for single (s) and married filing jointly (m). Head of household uses single.
  // std: standard deduction, ex: personal exemption (per filer), dep: per dependent,
  // exC / depC: exemption taken as a tax credit, pay: employee payroll taxes [name, rate, annual wage cap or 0].
  // local: 'nyc' | 'md' | 'rate' (a free local rate box with a hint), lh: hint for the local box.
  var S = {
    AL: { n: 'Alabama', b: { s: [[0, .02], [500, .04], [3000, .05]], m: [[0, .02], [1000, .04], [6000, .05]] }, ex: { s: 1500, m: 3000 }, sp: 'AL', local: 'rate', lh: 'Birmingham, Bessemer, Gadsden and a few other cities charge an occupational tax (about 0.5% to 2%).' },
    AK: { n: 'Alaska', none: 1, pay: [['Unemployment insurance (SUI)', .005, 54200]] },
    AZ: { n: 'Arizona', b: { s: [[0, .025]], m: [[0, .025]] }, std: { s: 8350, m: 16700 }, depC: 100 },
    AR: { n: 'Arkansas', b: { s: [[0, .02], [4600, .039]], m: [[0, .02], [4600, .039]] }, std: { s: 2470, m: 4940 }, exC: { s: 29, m: 58 }, depC: 29 },
    CA: { n: 'California', b: { s: [[0, .01], [11079, .02], [26264, .04], [41452, .06], [57542, .08], [72724, .093], [371479, .103], [445771, .113], [742953, .123], [1000000, .133]],
                                m: [[0, .01], [22158, .02], [52528, .04], [82904, .06], [115084, .08], [145448, .093], [742958, .103], [891542, .113], [1000000, .123], [1485906, .133]] },
          std: { s: 5540, m: 11080 }, exC: { s: 153, m: 306 }, depC: 153, sp: 'CA', pay: [['CA SDI (disability + paid family leave)', .013, 0]] },
    CO: { n: 'Colorado', b: { s: [[0, .044]], m: [[0, .044]] }, std: { s: 16100, m: 32200 }, pay: [['Colorado FAMLI', .0044, 184500]], local: 'rate', lh: 'Denver, Aurora, Greenwood Village, Glendale and Sheridan charge a flat monthly occupational privilege tax ($2 to $5.75 a month). Enter it as a yearly amount in "other deductions" if it applies.' },
    CT: { n: 'Connecticut', b: { s: [[0, .02], [10000, .045], [50000, .055], [100000, .06], [200000, .065], [250000, .069], [500000, .0699]],
                                 m: [[0, .02], [20000, .045], [100000, .055], [200000, .06], [400000, .065], [500000, .069], [1000000, .0699]] }, sp: 'CT', pay: [['CT Paid Leave', .005, 184500]] },
    DE: { n: 'Delaware', b: { s: [[0, 0], [2000, .022], [5000, .039], [10000, .048], [20000, .052], [25000, .0555], [60000, .066]], m: [[0, 0], [2000, .022], [5000, .039], [10000, .048], [20000, .052], [25000, .0555], [60000, .066]] },
          std: { s: 3250, m: 6500 }, exC: { s: 110, m: 220 }, depC: 110, local: 'rate', lh: 'Wilmington residents and workers pay a 1.25% city wage tax.' },
    DC: { n: 'District of Columbia', b: { s: [[0, .04], [10000, .06], [40000, .065], [60000, .085], [250000, .0925], [500000, .0975], [1000000, .1075]], m: [[0, .04], [10000, .06], [40000, .065], [60000, .085], [250000, .0925], [500000, .0975], [1000000, .1075]] }, std: { s: 16100, m: 32200 } },
    FL: { n: 'Florida', none: 1 },
    GA: { n: 'Georgia', b: { s: [[0, .0519]], m: [[0, .0519]] }, std: { s: 12000, m: 24000 }, dep: 4000 },
    HI: { n: 'Hawaii', b: { s: [[0, .014], [9600, .032], [14400, .055], [19200, .064], [24000, .068], [36000, .072], [48000, .076], [125000, .079], [175000, .0825], [225000, .09], [275000, .10], [325000, .11]],
                            m: [[0, .014], [19200, .032], [28800, .055], [38400, .064], [48000, .068], [72000, .072], [96000, .076], [250000, .079], [350000, .0825], [450000, .09], [550000, .10], [650000, .11]] },
          std: { s: 4400, m: 8800 }, ex: { s: 1144, m: 2288 }, dep: 1144, pay: [['Hawaii TDI (capped at $7.50 a week)', .005, 78000]] },
    ID: { n: 'Idaho', b: { s: [[0, 0], [4811, .053]], m: [[0, 0], [9622, .053]] }, std: { s: 16100, m: 32200 } },
    IL: { n: 'Illinois', b: { s: [[0, .0495]], m: [[0, .0495]] }, ex: { s: 2925, m: 5850 }, dep: 2925, sp: 'IL' },
    IN: { n: 'Indiana', b: { s: [[0, .0295]], m: [[0, .0295]] }, ex: { s: 1000, m: 2000 }, dep: 1000, local: 'rate', lh: 'Every Indiana county charges its own income tax, from about 0.5% to 3%. Enter your county rate from the Indiana DOR county tax list.' },
    IA: { n: 'Iowa', b: { s: [[0, .038]], m: [[0, .038]] }, std: { s: 16100, m: 32200 }, exC: { s: 40, m: 80 }, depC: 40, local: 'rate', lh: 'Some Iowa school districts add a surtax, charged as a percent of your state tax. Most people can leave this at 0.' },
    KS: { n: 'Kansas', b: { s: [[0, .052], [23000, .0558]], m: [[0, .052], [46000, .0558]] }, std: { s: 3605, m: 8240 }, ex: { s: 9160, m: 18320 }, dep: 2320 },
    KY: { n: 'Kentucky', b: { s: [[0, .035]], m: [[0, .035]] }, std: { s: 3360, m: 3360 }, local: 'rate', lh: 'Most Kentucky cities and counties charge an occupational license tax (often 1% to 2.5%; Louisville about 2.2%, Lexington 2.25%).' },
    LA: { n: 'Louisiana', b: { s: [[0, .03]], m: [[0, .03]] }, std: { s: 12875, m: 25750 } },
    ME: { n: 'Maine', b: { s: [[0, .058], [27399, .0675], [64849, .0715]], m: [[0, .058], [54849, .0675], [129749, .0715]] }, std: { s: 8350, m: 16700 }, ex: { s: 5300, m: 10600 }, depC: 305, pay: [['Maine Paid Family & Medical Leave', .005, 184500]] },
    MD: { n: 'Maryland', b: { s: [[0, .02], [1000, .03], [2000, .04], [3000, .0475], [100000, .05], [125000, .0525], [150000, .055], [250000, .0575], [500000, .0625], [1000000, .065]],
                              m: [[0, .02], [1000, .03], [2000, .04], [3000, .0475], [150000, .05], [175000, .0525], [225000, .055], [300000, .0575], [600000, .0625], [1200000, .065]] },
          std: { s: 3350, m: 6700 }, sp: 'MD', local: 'md' },
    MA: { n: 'Massachusetts', b: { s: [[0, .05], [1083150, .09]], m: [[0, .05], [1083150, .09]] }, ex: { s: 4400, m: 8800 }, dep: 1000, pay: [['MA Paid Family & Medical Leave', .0046, 184500]] },
    MI: { n: 'Michigan', b: { s: [[0, .0425]], m: [[0, .0425]] }, ex: { s: 5900, m: 11800 }, dep: 5900, local: 'rate', lh: 'Detroit residents pay 2.4%, and 23 other Michigan cities charge about 1% (Grand Rapids 1.5%). Enter your city rate if it applies.' },
    MN: { n: 'Minnesota', b: { s: [[0, .0535], [33310, .068], [109430, .0785], [203150, .0985]], m: [[0, .0535], [48700, .068], [193480, .0785], [337930, .0985]] }, std: { s: 15300, m: 30600 }, dep: 5300, sp: 'MN', pay: [['Minnesota Paid Leave', .0044, 185000]] },
    MS: { n: 'Mississippi', b: { s: [[0, 0], [10000, .04]], m: [[0, 0], [10000, .04]] }, std: { s: 2300, m: 4600 }, ex: { s: 6000, m: 12000 }, dep: 1500 },
    MO: { n: 'Missouri', b: { s: [[0, 0], [1348, .02], [2696, .025], [4044, .03], [5392, .035], [6740, .04], [8088, .045], [9436, .047]], m: [[0, 0], [1348, .02], [2696, .025], [4044, .03], [5392, .035], [6740, .04], [8088, .045], [9436, .047]] }, std: { s: 16100, m: 32200 }, local: 'rate', lh: 'Kansas City and St. Louis charge a 1% earnings tax on residents and on people who work there.' },
    MT: { n: 'Montana', b: { s: [[0, .047], [47500, .0565]], m: [[0, .047], [95000, .0565]] }, std: { s: 16100, m: 32200 } },
    NE: { n: 'Nebraska', b: { s: [[0, .0246], [4130, .0351], [24760, .0455]], m: [[0, .0246], [8250, .0351], [49530, .0455]] }, std: { s: 8850, m: 17700 }, exC: { s: 176, m: 352 }, depC: 176 },
    NV: { n: 'Nevada', none: 1 },
    NH: { n: 'New Hampshire', none: 1 },
    NJ: { n: 'New Jersey', b: { s: [[0, .014], [20000, .0175], [35000, .035], [40000, .05525], [75000, .0637], [500000, .0897], [1000000, .1075]],
                                m: [[0, .014], [20000, .0175], [50000, .0245], [70000, .035], [80000, .05525], [150000, .0637], [500000, .0897], [1000000, .1075]] },
          ex: { s: 1000, m: 2000 }, dep: 1500, pay: [['NJ unemployment + workforce (UI/WF)', .00425, 44800], ['NJ disability insurance (TDI)', .0019, 171100], ['NJ family leave insurance (FLI)', .0023, 171100]], local: 'rate', lh: 'Newark charges employers a 1% payroll tax, not taken from your pay. Most people can leave this at 0.' },
    NM: { n: 'New Mexico', b: { s: [[0, .015], [5500, .032], [16500, .043], [33500, .047], [66500, .049], [210000, .059]], m: [[0, .015], [8000, .032], [25000, .043], [50000, .047], [100000, .049], [315000, .059]] }, std: { s: 16100, m: 32200 }, sp: 'NM' },
    NY: { n: 'New York', b: { s: [[0, .039], [8500, .044], [11700, .0515], [13900, .054], [80650, .059], [215400, .0685], [1077550, .0965], [5000000, .103], [25000000, .109]],
                              m: [[0, .039], [17150, .044], [23600, .0515], [27900, .054], [161550, .059], [323200, .0685], [2155350, .0965], [5000000, .103], [25000000, .109]] },
          std: { s: 8000, m: 16050 }, dep: 1000, pay: [['NY disability insurance (SDI, max $31.20)', .005, 6240], ['NY Paid Family Leave (max $411.91)', .00432, 95347.22]], local: 'nyc' },
    NC: { n: 'North Carolina', b: { s: [[0, .0399]], m: [[0, .0399]] }, std: { s: 12750, m: 25500 } },
    ND: { n: 'North Dakota', b: { s: [[0, 0], [48475, .0195], [244825, .025]], m: [[0, 0], [80975, .0195], [298075, .025]] }, std: { s: 16100, m: 32200 } },
    OH: { n: 'Ohio', b: { s: [[0, 0], [26050, .0275]], m: [[0, 0], [26050, .0275]] }, sp: 'OH', local: 'rate', lh: 'Most Ohio cities and many school districts charge an income tax (Columbus 2.5%, Cleveland 2.5%, Cincinnati 1.8%). Enter your city rate.' },
    OK: { n: 'Oklahoma', b: { s: [[0, 0], [3750, .025], [4900, .035], [7200, .045]], m: [[0, 0], [7500, .025], [9800, .035], [14400, .045]] }, std: { s: 6350, m: 12700 }, ex: { s: 1000, m: 2000 }, dep: 1000 },
    OR: { n: 'Oregon', b: { s: [[0, .0475], [4550, .0675], [11400, .0875], [125000, .099]], m: [[0, .0475], [9100, .0675], [22800, .0875], [250000, .099]] }, std: { s: 2910, m: 5820 }, depC: 256, sp: 'OR',
          pay: [['Oregon Paid Leave', .006, 184500], ['Oregon statewide transit tax', .001, 0]], local: 'rate', lh: 'Portland-area residents may owe Metro SHS (1%) and Multnomah County Preschool for All (1.5%) taxes on income over $125,000 single / $200,000 joint. TriMet and Lane transit taxes are paid by employers.' },
    PA: { n: 'Pennsylvania', b: { s: [[0, .0307]], m: [[0, .0307]] }, sp: 'PA', pay: [['PA unemployment (UC)', .0007, 0]], local: 'rate', lh: 'Almost every Pennsylvania town charges an earned income tax, usually 1% to 2% (Philadelphia residents 3.74%). Enter your local rate.' },
    RI: { n: 'Rhode Island', b: { s: [[0, .0375], [82050, .0475], [186450, .0599]], m: [[0, .0375], [82050, .0475], [186450, .0599]] }, std: { s: 11200, m: 22400 }, ex: { s: 5250, m: 10500 }, dep: 5250, sp: 'RI', pay: [['RI TDI (disability + caregiver)', .011, 100000]] },
    SC: { n: 'South Carolina', b: { s: [[0, 0], [3640, .03], [18230, .06]], m: [[0, 0], [3640, .03], [18230, .06]] }, std: { s: 8350, m: 16700 }, dep: 4930 },
    SD: { n: 'South Dakota', none: 1 },
    TN: { n: 'Tennessee', none: 1 },
    TX: { n: 'Texas', none: 1 },
    UT: { n: 'Utah', b: { s: [[0, .045]], m: [[0, .045]] }, sp: 'UT' },
    VT: { n: 'Vermont', b: { s: [[0, .0335], [49400, .066], [119700, .076], [249700, .0875]], m: [[0, .0335], [82500, .066], [199450, .076], [304000, .0875]] }, std: { s: 7650, m: 15300 }, ex: { s: 5300, m: 10600 }, dep: 5300 },
    VA: { n: 'Virginia', b: { s: [[0, .02], [3000, .03], [5000, .05], [17000, .0575]], m: [[0, .02], [3000, .03], [5000, .05], [17000, .0575]] }, std: { s: 8750, m: 17500 }, ex: { s: 930, m: 1860 }, dep: 930 },
    WA: { n: 'Washington', none: 1, pay: [['WA Paid Family & Medical Leave', .00807, 184500], ['WA Cares long-term care', .0058, 0]] },
    WV: { n: 'West Virginia', b: { s: [[0, .0222], [10000, .0296], [25000, .0333], [40000, .0444], [60000, .0482]], m: [[0, .0222], [10000, .0296], [25000, .0333], [40000, .0444], [60000, .0482]] }, ex: { s: 2000, m: 4000 }, dep: 2000 },
    WI: { n: 'Wisconsin', b: { s: [[0, .035], [15110, .044], [51950, .053], [332720, .0765]], m: [[0, .035], [20150, .044], [69260, .053], [443630, .0765]] }, std: { s: 13960, m: 25840 }, ex: { s: 700, m: 1400 }, dep: 700, sp: 'WI' },
    WY: { n: 'Wyoming', none: 1 }
  };

  // Maryland 2026 county rates (Maryland Department of Legislative Services, 2026 county local tax rates).
  // Anne Arundel and Frederick use graduated rates; the figure shown is the rate on most middle incomes.
  var MD_COUNTIES = { 'Allegany': .032, 'Anne Arundel': .0294, 'Baltimore City': .032, 'Baltimore County': .032, 'Calvert': .032, 'Caroline': .032, 'Carroll': .0303, 'Cecil': .0274,
    'Charles': .0303, 'Dorchester': .033, 'Frederick': .0296, 'Garrett': .0265, 'Harford': .0306, 'Howard': .032, 'Kent': .033, 'Montgomery': .032, "Prince George's": .032,
    "Queen Anne's": .032, "St. Mary's": .032, 'Somerset': .032, 'Talbot': .024, 'Washington': .0295, 'Wicomico': .032, 'Worcester': .0225 };
  // New York City resident tax (NYC Administrative Code 11-1701; unchanged since 2017)
  var NYC = { s: [[0, .03078], [12000, .03762], [25000, .03819], [50000, .03876]], m: [[0, .03078], [21600, .03762], [45000, .03819], [90000, .03876]] };

  var ABBR = Object.keys(S).sort(function (a, b) { return S[a].n.localeCompare(S[b].n); });
  ABBR.forEach(function (k) { S[k].code = k; S[k].slug = S[k].n.toLowerCase().replace(/ /g, '-'); });

  // ---------------------------------------------------------------- helpers
  function bracketTax(x, br) {
    if (x <= 0) return 0;
    var t = 0;
    for (var i = 0; i < br.length; i++) {
      var lo = br[i][0], hi = i + 1 < br.length ? br[i + 1][0] : Infinity;
      if (x > lo) t += (Math.min(x, hi) - lo) * br[i][1];
    }
    return t;
  }
  function marginal(x, br) {
    var r = 0;
    for (var i = 0; i < br.length; i++) if (x > br[i][0] || (i === 0)) r = br[i][1];
    return r;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fs(status) { return status === 'married' ? 'm' : 's'; } // mfs uses the single table too // state tables: HoH uses single

  // ---------------------------------------------------------------- federal income tax (annual estimate)
  // Matches IRS Pub. 15-T's percentage method for a 2020-or-later W-4 with no Step 2 box: the tables subtract the
  // standard deduction, so annualized withholding = tax on (wages - pre-tax deductions - standard deduction) - credits.
  // OBBBA deductions for a given MAGI. Married filing separately cannot take tips, overtime or the senior deduction.
  function obbbaDeductions(magi, o) {
    var st = o.status || 'single', m = st === 'married' ? 'm' : 's', mfs = st === 'mfs', B = FED.obbba;
    var over = function (from) { return Math.max(0, magi - from); };
    var tips = mfs ? 0 : Math.max(0, Math.min(+o.tips || 0, B.tips) - B.tipsRate * over(B.tipsOT[m]));
    var ot = mfs ? 0 : Math.max(0, Math.min(+o.otPremium || 0, B.overtime[m]) - B.tipsRate * over(B.tipsOT[m]));
    var car = Math.max(0, Math.min(+o.carInterest || 0, B.car) - B.carRate * over(B.carFrom[m]));
    var n65 = Math.max(0, Math.min(+o.age65 || 0, st === 'married' ? 2 : 1));
    var senior = mfs ? 0 : Math.max(0, n65 * B.senior - B.seniorRate * over(B.seniorFrom[m]));
    var addStd = n65 * (st === 'married' || mfs ? FED.addStd65.married : FED.addStd65.unmarried);
    return { tips: tips, overtime: ot, car: car, senior: senior, addStd: addStd, total: tips + ot + car + senior + addStd };
  }
  // Annual federal income tax. The standard deduction comes off as in IRS Pub. 15-T. OBBBA deductions are applied as if
  // claimed on W-4 Step 4(b). With another job (o.otherJob), the tax on the combined income is split so this job carries
  // everything above what the other job withholds on its own: that extra is the W-4 Step 4(c) amount.
  function federalTax(wages, o) {
    var st = o.status || 'single';
    var other = Math.max(0, +o.otherJob || 0);
    var magi = wages + (+o.otherIncome || 0) + other;
    var ob = obbbaDeductions(magi, o);
    var ded = FED.std[st] + (+o.extraDeductions || 0) + ob.total;
    if (o.itemized && +o.itemized > FED.std[st] + ob.addStd) ded = +o.itemized + ob.total - ob.addStd; // itemizers lose only the extra 65+ standard amount
    var taxable = Math.max(0, magi - ded);
    var tax = bracketTax(taxable, FED.brackets[st]);
    var credits = (+o.kids || 0) * FED.ctc + (+o.otherDeps || 0) * FED.otherDep;
    if (o.ctcPhaseout) credits = Math.max(0, credits - Math.ceil(Math.max(0, magi - FED.ctcPhase[st === 'married' ? 'm' : 's']) / 1000) * 50);
    var usedCredits = Math.min(credits, tax);
    var total = Math.max(0, tax - credits);
    var otherAlone = other ? bracketTax(Math.max(0, other - FED.std[st]), FED.brackets[st]) : 0;
    var thisJob = Math.max(0, total - otherAlone);
    return { taxable: taxable, beforeCredits: tax, credits: usedCredits, creditsAll: credits, tax: thisJob, totalTax: total, otherJobTax: otherAlone,
             marginal: marginal(taxable, FED.brackets[st]), obbba: ob, deduction: ded, magi: magi };
  }

  // ---------------------------------------------------------------- state income tax (annual estimate)
  function stateTax(code, wages, o) {
    var s = S[code];
    if (!s || s.none) return { tax: 0, taxable: 0, marginal: 0, credits: 0 };
    var f = fs(o.status), deps = (o.kids || 0) + (o.otherDeps || 0), agi = wages;
    var std = s.std ? s.std[f] : 0, ex = s.ex ? s.ex[f] : 0, depAmt = (s.dep || 0) * deps;
    var credits = (s.exC ? s.exC[f] : 0) + (s.depC || 0) * deps;
    var br = s.b[f], extraTax = 0;
    switch (s.sp) {
      case 'AL': // std deduction phases down with AGI; dependent exemption by AGI; federal income tax is deductible
        if (f === 's') std = clamp(3000 - Math.max(0, Math.ceil((agi - 25499) / 500)) * 25, 2500, 3000);
        else std = clamp(8500 - Math.max(0, Math.ceil((agi - 25999) / 500)) * 175, 5000, 8500);
        depAmt = deps * (agi <= 50000 ? 1000 : agi <= 100000 ? 500 : 300);
        std += federalTax(wages, o).tax; // Alabama lets you deduct federal income tax paid
        break;
      case 'CA': // exemption credits shrink $6 ($12 joint) per $2,500 above the AGI threshold
        var thr = f === 'm' ? 504411 : 252203, step = f === 'm' ? 12 : 6;
        if (agi > thr) credits = Math.max(0, credits - Math.ceil((agi - thr) / 2500) * step * (1 + deps));
        break;
      case 'CT': // personal exemption phase-out, 2% bracket phase-out and benefit recapture
        ex = f === 'm' ? Math.max(0, 24000 - Math.max(0, Math.ceil((agi - 48000) / 1000)) * 1000) : Math.max(0, 15000 - Math.max(0, Math.ceil((agi - 30000) / 1000)) * 1000);
        var lowCut = f === 'm' ? Math.min(20000, Math.max(0, Math.ceil((agi - 100500) / 5000)) * 2000) : Math.min(10000, Math.max(0, Math.ceil((agi - 56500) / 5000)) * 1000);
        extraTax += lowCut * (.045 - .02);
        if (f === 'm') {
          extraTax += Math.min(500, Math.max(0, Math.ceil((agi - 210000) / 10000)) * 50);
          extraTax += Math.min(5400, Math.max(0, Math.ceil((agi - 400000) / 10000)) * 180);
        } else {
          extraTax += Math.min(250, Math.max(0, Math.ceil((agi - 105000) / 5000)) * 25);
          extraTax += Math.min(3150, Math.max(0, Math.ceil((Math.min(agi, 500000) - 200000) / 5000)) * 90 + Math.max(0, Math.ceil((agi - 500000) / 5000)) * 50);
        }
        break;
      case 'IL': if (agi > (f === 'm' ? 500000 : 250000)) { ex = 0; depAmt = 0; } break;
      case 'MD': // $3,200 exemption per person, phased out above $100k single / $150k joint
        var per = f === 'm' ? (agi <= 150000 ? 3200 : agi <= 175000 ? 1600 : agi <= 200000 ? 800 : 0) : (agi <= 100000 ? 3200 : agi <= 125000 ? 1600 : agi <= 150000 ? 800 : 0);
        ex = per * (f === 'm' ? 2 : 1); depAmt = per * deps;
        break;
      case 'MN': // standard deduction reduced above $244,400 AGI
        if (agi > 244400) std = Math.max(std * .2, std - Math.min((Math.min(agi, 337800) - 244400) * .03 + Math.max(0, agi - 337800) * .10, std * .8));
        break;
      case 'NM': depAmt = Math.max(0, deps - 1) * 4000; break;
      case 'OH': // exemption depends on income; none above $500k
        var oe = agi <= 40000 ? 2400 : agi <= 80000 ? 2150 : agi < 500000 ? 1900 : 0;
        ex = oe * (f === 'm' ? 2 : 1); depAmt = oe * deps;
        break;
      case 'OR': // exemption credit not allowed above $100k single / $200k joint
        credits = agi > (f === 'm' ? 200000 : 100000) ? 0 : (f === 'm' ? 512 : 256) + 256 * deps;
        break;
      case 'PA': break;
      case 'RI': // deductions and exemptions phase out between $261,000 and $290,800
        var keep = clamp((290800 - agi) / (290800 - 261000), 0, 1); std *= keep; ex *= keep; depAmt *= keep;
        break;
      case 'UT': // taxpayer credit: 6% of the federal standard deduction (+ dependent exemptions), less 1.3 cents per $ above the base
        var base = f === 'm' ? 36426 : 18213;
        credits = Math.max(0, .06 * (FED.std[o.status || 'single'] + 2111 * deps) - .013 * Math.max(0, agi - base));
        break;
      case 'WI': // sliding-scale standard deduction
        var w0 = f === 'm' ? 29039 : 20119, w1 = f === 'm' ? 159690 : 136453;
        std = std * clamp((w1 - agi) / (w1 - w0), 0, 1);
        break;
    }
    var taxable = Math.max(0, wages - std - ex - depAmt);
    var tax = Math.max(0, bracketTax(taxable, br) + extraTax - credits);
    return { tax: tax, taxable: taxable, credits: credits, marginal: marginal(taxable, br) };
  }

  function localTax(code, wages, stTaxable, o) {
    var s = S[code]; if (!s || !s.local) return 0;
    if (s.local === 'nyc') return o.nyc ? bracketTax(stTaxable, NYC[fs(o.status)]) : 0;
    if (s.local === 'md') return wages > 0 ? stTaxable * (MD_COUNTIES[o.county] != null ? MD_COUNTIES[o.county] : MD_COUNTIES['Montgomery']) : 0;
    return Math.max(0, wages) * clamp((o.localRate || 0) / 100, 0, .1);
  }

  // ---------------------------------------------------------------- full paycheck
  // o: { salary, state, status: single|married|hoh, periods (52|26|24|12|1), k401 (annual $), k401Pct, health (annual pre-tax
  //      section 125: health/dental/vision/HSA/FSA), kids, otherDeps, otherIncome, extraDeductions, extraWithholding (per period),
  //      postTax (annual after-tax deductions), nyc (bool), county, localRate (%) }
  function paycheck(o) {
    o = o || {};
    var gross = Math.max(0, +o.salary || 0) + Math.max(0, +o.tips || 0), periods = +o.periods || 26, st = o.state || 'TX';
    var k401 = Math.min(Math.max(0, o.k401Pct != null && o.k401Pct !== '' ? gross * o.k401Pct / 100 : (+o.k401 || 0)), FED.k401Limit, gross);
    var health = Math.min(Math.max(0, +o.health || 0), gross - k401);
    var ficaWages = Math.max(0, gross - health);
    var fedWages = Math.max(0, gross - k401 - health);
    var fed = federalTax(fedWages, o);
    var ss = Math.min(ficaWages, FED.ssWageBase) * FED.ssRate;
    var med = ficaWages * FED.medRate, addl = Math.max(0, ficaWages - FED.addlMedThreshold) * FED.addlMedRate;
    var stateWages = st === 'PA' ? Math.max(0, gross - health) : fedWages; // Pennsylvania taxes 401(k) deferrals
    var sTax = stateTax(st, stateWages, o);
    var local = localTax(st, stateWages, sTax.taxable, o);
    var pay = ((S[st] && S[st].pay) || []).map(function (p) { return { name: p[0], amount: (p[2] ? Math.min(ficaWages, p[2]) : ficaWages) * p[1] }; });
    var payTotal = pay.reduce(function (a, p) { return a + p.amount; }, 0);
    var extraW = Math.max(0, +o.extraWithholding || 0) * periods;
    var postTax = Math.max(0, +o.postTax || 0);
    var taxes = fed.tax + extraW + ss + med + addl + sTax.tax + local + payTotal;
    var net = gross - k401 - health - postTax - taxes;
    var r = {
      year: TAX_YEAR, state: st, stateName: S[st] ? S[st].n : st, periods: periods, gross: gross,
      federal: fed.tax + extraW, federalMarginal: fed.marginal, fedTaxable: fed.taxable,
      socialSecurity: ss, medicare: med + addl, stateTax: sTax.tax, stateMarginal: sTax.marginal, stateTaxable: sTax.taxable,
      local: local, statePayroll: pay, statePayrollTotal: payTotal, k401: k401, health: health, postTax: postTax,
      totalTax: taxes, net: net, fed: fed, tips: Math.max(0, +o.tips || 0),
      effectiveRate: gross ? taxes / gross : 0,
      // marginal rate on the next dollar of pay (federal + state + FICA), used for raise and bonus maths
      marginalAll: 0
    };
    r.perPeriod = function (v) { return v / periods; };
    return r;
  }
  // W-4 helper: the numbers to write on Form W-4 (2026) for this job.
  function w4(o) {
    o = o || {};
    var r = paycheck(o), st = o.status || 'single';
    var alone = paycheck(Object.assign({}, o, { otherJob: 0 }));
    var step4c = Math.max(0, (r.federal - (Math.max(0, +o.extraWithholding || 0) * r.periods)) - (alone.federal - (Math.max(0, +o.extraWithholding || 0) * r.periods)));
    var ob = r.fed.obbba;
    return {
      step2: (+o.otherJob || 0) > 0,
      step3: (+o.kids || 0) * FED.ctc + (+o.otherDeps || 0) * FED.otherDep,
      step4a: +o.otherIncome || 0,
      step4b: Math.round((+o.extraDeductions || 0) + ob.total),
      step4c: (step4c / r.periods) + Math.max(0, +o.extraWithholding || 0),
      step4cJob: step4c / r.periods,
      obbba: ob, highIncome: r.fed.magi > (st === 'married' ? 400000 : 200000), result: r
    };
  }

  // Full-year income tax estimate (federal + state) with refund or balance due, like a simplified 1040.
  function incomeTax(o) {
    o = o || {};
    var st = o.status || 'single', code = o.state || 'TX';
    var wages = Math.max(0, +o.wages || 0), other = Math.max(0, +o.otherIncome || 0), se = Math.max(0, +o.seIncome || 0);
    var seT = se ? selfEmployment(se, { w2Wages: wages, status: st }) : { seTax: 0, deduction: 0 };
    var fo = Object.assign({}, o, { otherIncome: other + se - seT.deduction, ctcPhaseout: true, otherJob: 0, extraDeductions: 0 });
    var fed = federalTax(wages, fo);
    // refundable additional child tax credit: unused child credit, up to $1,700 a child and 15% of earned income over $2,500
    var childCredit = (+o.kids || 0) * FED.ctc, unused = Math.max(0, Math.min(childCredit, fed.creditsAll) - fed.credits);
    var actc = Math.min(unused, (+o.kids || 0) * FED.ctcRefundable, Math.max(0, (wages + se - 2500) * .15));
    var fedTotal = fed.totalTax + seT.seTax - actc;
    var stWages = wages + other + se - seT.deduction;
    var sTax = stateTax(code, stWages, o), local = localTax(code, stWages, sTax.taxable, o);
    var fedPaid = (+o.fedWithheld || 0) + (+o.estPaid || 0), stPaid = +o.stateWithheld || 0;
    return {
      income: wages + other + se, agi: wages + other + se - seT.deduction, deduction: fed.deduction, taxable: fed.taxable,
      fedIncomeTax: fed.beforeCredits, credits: fed.credits, actc: actc, seTax: seT.seTax, fedTotal: fedTotal, obbba: fed.obbba,
      fedRefund: fedPaid - fedTotal, stateTax: sTax.tax + local, stateRefund: stPaid - sTax.tax - local, stateName: S[code] ? S[code].n : code,
      marginal: fed.marginal, effective: (wages + other + se) ? (fedTotal + sTax.tax + local) / (wages + other + se) : 0
    };
  }

  // Marriage penalty or bonus: two single (or HoH) returns vs married filing jointly vs separately.
  function marriage(o) {
    var a = Math.max(0, +o.a || 0), b = Math.max(0, +o.b || 0), kids = +o.kids || 0, code = o.state || 'TX';
    function ret(wages, status, k) {
      var f = federalTax(wages, { status: status, kids: k, ctcPhaseout: true });
      var s = stateTax(code, wages, { status: status, kids: k });
      return { fed: f.totalTax, state: s.tax, total: f.totalTax + s.tax };
    }
    var hi = a >= b;
    var sa = ret(a, kids && hi ? 'hoh' : 'single', hi ? kids : 0), sb = ret(b, kids && !hi ? 'hoh' : 'single', hi ? 0 : kids);
    var jt = ret(a + b, 'married', kids);
    var ma = ret(a, 'mfs', hi ? kids : 0), mb = ret(b, 'mfs', hi ? 0 : kids);
    var single = { fed: sa.fed + sb.fed, state: sa.state + sb.state, total: sa.total + sb.total };
    var mfs = { fed: ma.fed + mb.fed, state: ma.state + mb.state, total: ma.total + mb.total };
    return { single: single, joint: jt, mfs: mfs, penalty: jt.total - single.total, stateName: S[code] ? S[code].n : code };
  }

  // marginal take-home on extra pay: compute precisely by difference
  function extraPay(o, extra) {
    var a = paycheck(o), b = paycheck(Object.assign({}, o, { salary: (+o.salary || 0) + extra }));
    return { before: a, after: b, extraNet: b.net - a.net, extraTax: (b.totalTax - a.totalTax), keepRate: extra ? (b.net - a.net) / extra : 0 };
  }

  // Bonus withholding: federal flat 22% (37% over $1M of supplemental wages in the year) plus state and FICA on the bonus.
  function bonus(o, amount, ytdSupplemental) {
    amount = Math.max(0, +amount || 0);
    var prior = Math.max(0, +ytdSupplemental || 0);
    var under = Math.max(0, Math.min(amount, 1000000 - prior)), over = amount - under;
    var fedFlat = under * FED.supplemental + over * FED.supplementalOver1M;
    var diff = extraPay(o, amount);
    var fedActual = diff.after.federal - diff.before.federal;
    var ss = diff.after.socialSecurity - diff.before.socialSecurity, med = diff.after.medicare - diff.before.medicare;
    var stateT = (diff.after.stateTax - diff.before.stateTax) + (diff.after.local - diff.before.local) + (diff.after.statePayrollTotal - diff.before.statePayrollTotal);
    var k = diff.after.k401 - diff.before.k401;
    return { amount: amount, fedWithheld: fedFlat, fedOwed: fedActual, ss: ss, medicare: med, state: stateT, k401: k,
             netCheck: amount - fedFlat - ss - med - stateT - k, netTrue: diff.extraNet, refundEffect: fedFlat - fedActual };
  }

  function selfEmployment(netProfit, o) {
    o = o || {};
    var base = Math.max(0, netProfit) * .9235;
    var ss = Math.min(base, Math.max(0, FED.ssWageBase - (o.w2Wages || 0))) * .124;
    var med = base * .029;
    var addl = Math.max(0, base + (o.w2Wages || 0) - (o.status === 'married' ? 250000 : 200000)) * .009;
    addl = Math.min(addl, base * .009);
    var seTax = ss + med + addl, half = (ss + med) / 2;
    return { base: base, ss: ss, medicare: med + addl, seTax: seTax, deduction: half };
  }

  var SOURCES = {
    federal: [
      ['IRS: tax year 2026 inflation adjustments (Rev. Proc. 2025-32)', 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill'],
      ['IRS Publication 15-T, Federal Income Tax Withholding Methods (2026)', 'https://www.irs.gov/publications/p15t'],
      ['IRS: One Big Beautiful Bill Act deductions for tips, overtime, car loan interest and seniors', 'https://www.irs.gov/newsroom/one-big-beautiful-bill-act-tax-deductions-for-working-americans-and-seniors'],
      ['IRS Publication 15 (Circular E), Employer\'s Tax Guide', 'https://www.irs.gov/publications/p15'],
      ['IRS: Topic 751, Social Security and Medicare withholding rates', 'https://www.irs.gov/taxtopics/tc751'],
      ['SSA: 2026 contribution and benefit base ($184,500)', 'https://www.ssa.gov/oact/cola/cbb.html']
    ],
    states: [
      ['Tax Foundation: State Individual Income Tax Rates and Brackets, 2026 (compiled from state statutes and forms)', 'https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/'],
      ['EY: 2026 state disability, paid family and medical leave and long-term care rates and wage bases', 'https://taxnews.ey.com/news/2026-0131-2026-state-disability-paid-family-and-medical-leave-and-long-term-care-insurance-wage-base-and-rates'],
      ['Maryland Department of Legislative Services: 2026 county local income tax rates', 'https://dls.maryland.gov/pubs/prod/NoPblTabPDF/2026CountyLocalTaxRates.pdf']
    ]
  };
  // official revenue / tax department for each state (shown on every state page)
  var DOR = { AL: 'https://www.revenue.alabama.gov/', AK: 'https://labor.alaska.gov/estax/', AZ: 'https://azdor.gov/', AR: 'https://www.dfa.arkansas.gov/', CA: 'https://www.ftb.ca.gov/',
    CO: 'https://tax.colorado.gov/', CT: 'https://portal.ct.gov/drs', DE: 'https://revenue.delaware.gov/', DC: 'https://otr.cfo.dc.gov/', FL: 'https://floridarevenue.com/',
    GA: 'https://dor.georgia.gov/', HI: 'https://tax.hawaii.gov/', ID: 'https://tax.idaho.gov/', IL: 'https://tax.illinois.gov/', IN: 'https://www.in.gov/dor/',
    IA: 'https://revenue.iowa.gov/', KS: 'https://www.ksrevenue.gov/', KY: 'https://revenue.ky.gov/', LA: 'https://revenue.louisiana.gov/', ME: 'https://www.maine.gov/revenue/',
    MD: 'https://www.marylandtaxes.gov/', MA: 'https://www.mass.gov/orgs/massachusetts-department-of-revenue', MI: 'https://www.michigan.gov/treasury', MN: 'https://www.revenue.state.mn.us/',
    MS: 'https://www.dor.ms.gov/', MO: 'https://dor.mo.gov/', MT: 'https://mtrevenue.gov/', NE: 'https://revenue.nebraska.gov/', NV: 'https://tax.nv.gov/', NH: 'https://www.revenue.nh.gov/',
    NJ: 'https://www.nj.gov/treasury/taxation/', NM: 'https://www.tax.newmexico.gov/', NY: 'https://www.tax.ny.gov/', NC: 'https://www.ncdor.gov/', ND: 'https://www.tax.nd.gov/',
    OH: 'https://tax.ohio.gov/', OK: 'https://oklahoma.gov/tax.html', OR: 'https://www.oregon.gov/dor/', PA: 'https://www.revenue.pa.gov/', RI: 'https://tax.ri.gov/',
    SC: 'https://dor.sc.gov/', SD: 'https://dor.sd.gov/', TN: 'https://www.tn.gov/revenue.html', TX: 'https://comptroller.texas.gov/', UT: 'https://tax.utah.gov/', VT: 'https://tax.vermont.gov/',
    VA: 'https://www.tax.virginia.gov/', WA: 'https://dor.wa.gov/', WV: 'https://tax.wv.gov/', WI: 'https://www.revenue.wi.gov/', WY: 'https://revenue.wyo.gov/' };

  var api = { TAX_YEAR: TAX_YEAR, DATA_CHECKED: DATA_CHECKED, FED: FED, STATES: S, ABBR: ABBR, MD_COUNTIES: MD_COUNTIES, NYC: NYC, SOURCES: SOURCES, DOR: DOR,
    bracketTax: bracketTax, federalTax: federalTax, stateTax: stateTax, paycheck: paycheck, w4: w4, incomeTax: incomeTax, marriage: marriage, obbbaDeductions: obbbaDeductions, extraPay: extraPay, bonus: bonus, selfEmployment: selfEmployment };
  root.PayEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
