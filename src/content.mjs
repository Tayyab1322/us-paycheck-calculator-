// Page copy for every calculator: titles, quick answers (AEO), how-it-works, FAQs.
// Numbers inside the copy that depend on tax data are computed in build.mjs, not typed here.

export const CALCS = [
  {
    slug: 'take-home-pay-calculator', widget: 'allstates', short: 'Take-home pay by state', tag: 'Core tool',
    title: 'Take Home Pay Calculator 2026: Salary After Tax in All 50 States',
    desc: 'Free take home pay calculator: see your salary after tax in all 50 states and DC, ranked highest to lowest, with 2026 federal, FICA and state taxes.',
    h1: 'Take home pay calculator: one salary in all 50 states',
    card: 'Rank every state by what one salary actually pays you.',
    how: `<p>Enter one salary and filing status. The calculator runs the same 2026 federal tax, Social Security and Medicare for every state, then adds each state's income tax and employee payroll taxes (disability, paid family leave, unemployment). States are ranked by what is left. It works as a salary after tax calculator and a wages after tax calculator for any US state.</p>
<p>Federal tax and FICA are identical everywhere, so the gap between states is purely state and local tax. Nine states have no tax on wages: Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington and Wyoming. Washington and Alaska still take small payroll deductions.</p>`,
    faqs: [
      ['Which state has the highest take-home pay?', 'For most salaries the states with no wage income tax (Texas, Florida, Nevada, South Dakota, Tennessee, Wyoming, New Hampshire) tie at the top, followed closely by Alaska and Washington, which take small payroll deductions. The table above ranks them for your salary.'],
      ['Why is my take-home different in each state if federal tax is the same?', 'Federal income tax, Social Security and Medicare do not depend on where you live. The difference comes from state income tax rates and deductions, plus state payroll taxes such as California SDI or New York Paid Family Leave, and city taxes like New York City\'s.'],
      ['Does this include cost of living?', 'No. This ranks take-home pay only. To weigh a higher salary in an expensive state against a lower one elsewhere, use the job offer comparison, which lets you add a cost-of-living index for each city.']
    ]
  },
  {
    slug: 'job-offer-comparison-calculator', widget: 'compare', short: 'Compare 2 job offers', tag: 'Core tool',
    title: 'Job Offer Comparison Calculator: Take-Home Pay Across States',
    desc: 'Compare two job offers in different states side by side: take-home pay, taxes and cost of living. See what salary the second offer needs to match the first.',
    h1: 'Compare two job offers across states',
    card: 'Two salaries, two states: which one really pays more?',
    how: `<p>Each offer runs through the full 2026 paycheck calculation for its own state: federal income tax, Social Security, Medicare, state income tax, state payroll taxes and, where you choose them, city or county taxes. The difference you see is in take-home dollars, not gross salary.</p>
<p>If the cities cost different amounts to live in, enter a cost-of-living index for each (100 = national average; many free city indexes publish one). Take-home is divided by that index, so a $95,000 offer in an index-130 city is compared fairly with $80,000 in an index-95 city. The calculator also solves for the salary offer B would need to match offer A.</p>`,
    faqs: [
      ['How do I compare job offers in different states?', 'Compare take-home pay, not salary. Put both offers through the same paycheck calculation for their own state, then adjust for cost of living. A raise that moves you from a no-income-tax state to a high-tax state can shrink or vanish after taxes.'],
      ['Is a higher salary in California worth it versus Texas?', 'It depends on the size of the gap. California takes state income tax plus 1.3% SDI, while Texas takes neither. Enter both offers above: the calculator shows the exact salary California would need to pay to match the Texas take-home.'],
      ['What else should I compare besides take-home pay?', 'Employer 401(k) match, health insurance premiums, bonus targets, equity, commute costs and paid time off. Put your share of health premiums in the 401(k) and benefits fields so both offers are compared on the same basis.']
    ]
  },
  {
    slug: 'pay-raise-calculator', widget: 'raise', short: 'Raise reality check', tag: 'Core tool',
    title: 'Pay Raise Calculator: Percent Raise and How Much You Keep',
    desc: 'Pay raise calculator by percentage or dollar amount: see how much of a raise reaches your bank after federal, state and FICA taxes, and against inflation.',
    h1: 'Pay raise calculator: how much of your raise you keep',
    card: 'See how much of a raise reaches your bank after tax and inflation.',
    how: `<p>The calculator works out your full 2026 paycheck twice, once on your current salary and once with the raise, and shows the difference. That captures every tax that grows with pay: your top federal bracket, Social Security (until the $184,500 cap), Medicare, state tax and state payroll taxes. If you contribute a percent of pay to a 401(k), part of the raise goes there too.</p>
<p>The inflation check divides your new take-home by one year of price growth. If the raise is smaller than inflation, your real pay went down even though the number went up.</p>`,
    faqs: [
      ['How much of a raise do you actually take home?', 'Most people keep about 60 to 75 cents of each extra dollar. The rest goes to federal income tax at your top bracket (12% to 37%), 7.65% FICA, and state tax. The calculator shows your exact share.'],
      ['Can a raise put me in a higher tax bracket and lower my take-home?', 'No. Federal brackets are marginal: only the dollars above a bracket line are taxed at the higher rate, so a raise always increases take-home pay. Very rarely a benefit or credit that phases out by income can eat part of it.'],
      ['Is a 3% raise good?', 'A raise below inflation is a pay cut in real terms. Enter the current inflation rate in the calculator to see whether your raise grows your take-home in today\'s dollars.']
    ]
  },
  {
    slug: 'salary-increase-calculator', widget: 'increase', short: 'Salary increase', tag: 'Salary',
    title: 'Salary Increase Calculator: Percent Raise and New Salary',
    desc: 'Work out a salary increase as a percent, find your new salary after a percent raise, and see the extra pay per month, paycheck, week and hour. Free and instant.',
    h1: 'Salary increase calculator',
    card: 'Percent raise, new salary and the extra pay per month.',
    how: `<p>Percent increase = (new salary − old salary) ÷ old salary × 100. To find a new salary from a percent raise, multiply the old salary by (1 + percent ÷ 100). The tiles split the increase into monthly, biweekly, weekly and hourly amounts (hourly uses a 2,080-hour year).</p>
<p>These are gross figures. To see what the raise means after tax in your state, use the raise reality check.</p>`,
    faqs: [
      ['How do I calculate a percent salary increase?', 'Subtract the old salary from the new one, divide by the old salary and multiply by 100. From $60,000 to $64,500 is $4,500 ÷ $60,000 = 7.5%.'],
      ['What is a 5% raise on $50,000?', '$2,500 a year, so the new salary is $52,500. That is about $208 a month or $96 per biweekly paycheck before taxes.'],
      ['What is a normal annual raise?', 'Many US employers budget raises of around 3% to 4% a year, with promotions or job changes often bringing 10% or more. Compare any raise with inflation to see whether it raises your real pay.']
    ]
  },
  {
    slug: 'bonus-tax-calculator', widget: 'bonus', short: 'Bonus tax explained', tag: 'Core tool',
    title: 'Bonus Tax Calculator 2026: Your Bonus After Tax, Explained',
    desc: 'See what your bonus check will be after the 22% federal flat rate, FICA and state tax, and whether you will get some of it back at tax time. 2026 rules.',
    h1: 'Bonus tax calculator: your bonus after tax, explained',
    card: 'Why bonus checks look so small, and what you get back.',
    how: `<p>Employers usually withhold federal tax on a bonus with the IRS "percentage method" for supplemental wages: a flat <b>22%</b>, or 37% on supplemental pay above $1 million in a year (IRS Publication 15, section 7). Social Security (6.2%) and Medicare (1.45%) also come out, plus state tax and any 401(k) percentage.</p>
<p>A bonus is not taxed at a higher rate than salary. It is only <em>withheld</em> differently. When you file, the bonus is added to your wages and taxed at your real bracket. If your top bracket is 10% or 12%, the 22% withholding was too much and you get the difference back. If it is 24% or more, you may owe a little.</p>`,
    faqs: [
      ['Why was my bonus taxed so much?', 'Your employer withheld federal tax at the flat 22% supplemental rate, plus 7.65% FICA and state tax, so 30% to 40% can disappear from the check. Withholding is only a prepayment: if 22% is above your real bracket, the extra comes back in your refund.'],
      ['Are bonuses taxed at 40%?', 'No federal rate on bonuses is 40%. The flat federal withholding is 22% (37% only above $1 million). Add FICA and a high state rate and total withholding can approach 40%, but the actual tax is settled on your return at your normal brackets.'],
      ['How can I lower the tax on my bonus?', 'Ask whether your plan lets you put part of the bonus into your 401(k): that skips federal and most state income tax. You can also check that your W-4 is current so your regular withholding is not too high.'],
      ['Do states have a flat bonus tax rate too?', 'Many do. California withholds 10.23% on bonuses, and several other states publish their own supplemental rates. This calculator estimates the state amount at your normal state rate, which is what you finally owe.']
    ]
  },
  {
    slug: 'salary-to-hourly-calculator', widget: 's2h', short: 'Salary to hourly', tag: 'Salary',
    title: 'Salary to Hourly Calculator: Convert Annual Pay to Hourly Rate',
    desc: 'Convert an annual salary to an hourly wage, plus daily, weekly, biweekly and monthly pay. Adjust hours per week and paid weeks per year. Free and instant.',
    h1: 'Salary to hourly calculator',
    card: 'Turn an annual salary into an hourly, weekly and monthly rate.',
    how: `<p>Hourly rate = annual salary ÷ (hours per week × paid weeks per year). A standard full-time year is 40 hours × 52 weeks = 2,080 hours. If your paid holidays and vacation are part of the salary, keep 52 weeks; if you want the rate for hours actually worked, lower the weeks.</p>`,
    faqs: [
      ['How much is $60,000 a year per hour?', 'At 40 hours a week for 52 weeks, $60,000 ÷ 2,080 = $28.85 an hour.'],
      ['How many working hours are in a year?', '2,080 for a 40-hour week (40 × 52). With 10 holidays and 2 weeks of vacation you actually work about 1,920 to 2,000 hours.'],
      ['Is salary to hourly the same before and after tax?', 'This converts gross pay. For take-home pay per hour, run the salary through the paycheck calculator and divide the yearly take-home by your hours.']
    ]
  },
  {
    slug: 'hourly-to-salary-calculator', widget: 'h2s', short: 'Hourly to salary', tag: 'Salary',
    title: 'Hourly to Salary Calculator: Hourly Wage to Annual Salary',
    desc: 'Convert an hourly wage to annual salary, monthly, biweekly and weekly pay. Includes overtime hours at time and a half. Free hourly to yearly salary calculator.',
    h1: 'Hourly to salary calculator',
    card: 'Hourly wage to yearly, monthly and biweekly pay.',
    how: `<p>Annual pay = hourly rate × (regular hours + overtime hours × 1.5) × weeks worked. Overtime under the Fair Labor Standards Act is paid at 1.5 times the regular rate for hours above 40 in a week for non-exempt workers.</p>`,
    faqs: [
      ['How much is $25 an hour a year?', '$25 × 40 hours × 52 weeks = $52,000 a year before taxes.'],
      ['How much is $20 an hour biweekly?', '$20 × 80 hours = $1,600 every two weeks before taxes, or $41,600 a year.'],
      ['How do I convert hr to salary?', 'Multiply your hourly rate by the hours you work in a year. At 40 hours a week and 52 weeks that is 2,080 hours, so $30 an hour is $62,400 a year.'],
      ['Should I use 52 weeks or 50?', 'Use 52 if you get paid holidays and vacation. Use the number of weeks you are actually paid for if you are unpaid when you take time off.']
    ]
  },
  {
    slug: 'annual-income-calculator', widget: 'annual', short: 'Annual income', tag: 'Salary',
    title: 'Annual Income Calculator: Yearly Pay From Any Pay Period',
    desc: 'Work out your annual income from hourly, daily, weekly, biweekly, semi-monthly or monthly pay, for loan, rent or benefit forms. Free gross annual income calculator.',
    h1: 'Annual income calculator',
    card: 'Yearly income from hourly, weekly, biweekly or monthly pay.',
    how: `<p>Annual income = pay per period × periods per year: hourly × hours × 52, daily × 260 working days, weekly × 52, biweekly × 26, semi-monthly × 24, monthly × 12. Landlords, lenders and benefit forms usually want gross annual income: pay before taxes and deductions.</p>`,
    faqs: [
      ['Is annual income gross or net?', 'Gross. Annual income on applications means pay before taxes and deductions unless the form says otherwise.'],
      ['How do I calculate annual income from biweekly pay?', 'Multiply the gross amount of one paycheck by 26. A $2,300 biweekly check is $59,800 a year.'],
      ['What is the difference between biweekly and semi-monthly?', 'Biweekly is every two weeks, 26 paychecks a year. Semi-monthly is twice a month, 24 paychecks, so each check is slightly larger.']
    ]
  },
  {
    slug: 'hourly-paycheck-calculator', widget: 'paycheck', hourly: true, short: 'Hourly paycheck', tag: 'Paycheck',
    title: 'Hourly Paycheck Calculator: Take-Home Pay for Hourly Workers',
    desc: 'Calculate take-home pay for an hourly job in any state, with overtime, 2026 federal tax, FICA and state taxes. Weekly, biweekly or monthly paychecks.',
    h1: 'Hourly paycheck calculator',
    card: 'Take-home pay for hourly work, with overtime.',
    how: `<p>Gross pay = hourly rate × (regular hours + overtime hours × 1.5) for the period. Federal withholding then follows IRS Publication 15-T's percentage method for a 2020-or-later W-4, Social Security is 6.2% and Medicare 1.45%, and your state's tax and payroll deductions come off last.</p>`,
    faqs: [
      ['How much is $20 an hour after taxes?', 'Full time, $20 an hour is $41,600 a year. In a state with no income tax a single filer takes home about $35,600 of that in 2026. Pick your state above for your exact figure.'],
      ['Is overtime taxed more?', 'No. Overtime is regular wages and is withheld the same way; a bigger check just reaches higher brackets in the annualized withholding tables. From 2025 to 2028 you can also deduct the premium half of overtime pay on your federal return.'],
      ['Why is my first paycheck smaller?', 'Partial pay periods, benefit enrollment and one-time deductions are common causes. Check the hours paid and the deduction lines on your stub.']
    ]
  },
  {
    slug: 'overtime-calculator', widget: 'overtime', short: 'Overtime', tag: 'Hourly',
    title: 'Overtime Calculator: Overtime Pay and the New Overtime Deduction',
    desc: 'Calculate overtime pay at time and a half or double time, weekly and yearly totals, and your estimated federal "no tax on overtime" deduction for 2026.',
    h1: 'Overtime calculator',
    card: 'Overtime pay plus the new federal overtime deduction.',
    how: `<p>Overtime pay = hourly rate × multiplier × overtime hours. Under the federal Fair Labor Standards Act, non-exempt employees earn at least 1.5 times their regular rate for hours over 40 in a workweek. Some states add daily overtime (California pays 1.5× after 8 hours in a day and 2× after 12).</p>
<p>For tax years 2025 through 2028 the One Big Beautiful Bill Act lets you deduct "qualified overtime compensation", the premium part above your regular rate, up to $12,500 ($25,000 joint). It phases out at higher incomes and is claimed on your federal return.</p>`,
    faqs: [
      ['How is overtime calculated?', 'Multiply your regular hourly rate by 1.5 and by the hours over 40 in the week. At $22 an hour, 6 overtime hours pay $22 × 1.5 × 6 = $198.'],
      ['Is there no tax on overtime now?', 'Not fully. From 2025 to 2028 you can deduct the extra half of time-and-a-half pay on your federal return, up to $12,500 single or $25,000 joint. Social Security, Medicare and most state taxes still apply.'],
      ['Do salaried employees get overtime?', 'Only if they are non-exempt. Salaried workers paid below the FLSA salary threshold, or whose duties do not meet an exemption test, are still owed overtime.']
    ]
  },
  {
    slug: 'time-and-a-half-calculator', widget: 'tah', short: 'Time and a half', tag: 'Hourly',
    title: 'Time and a Half Calculator: 1.5x and Double Time Pay Rates',
    desc: 'Find your time and a half and double time pay rates in one step, and the pay for any number of overtime hours. Free time and a half calculator for hourly pay.',
    h1: 'Time and a half calculator',
    card: '1.5× and double-time rates in one step.',
    how: `<p>Time and a half = hourly rate × 1.5. Double time = hourly rate × 2. The extra you earn over straight time is half your rate for each time-and-a-half hour.</p>`,
    faqs: [
      ['What is time and a half for $18 an hour?', '$18 × 1.5 = $27 an hour.'],
      ['When do you get double time?', 'Federal law does not require double time. California requires it after 12 hours in a day and after 8 hours on the seventh straight workday; many union contracts include it for holidays.'],
      ['Is holiday pay time and a half?', 'Only if your employer or contract says so. Federal law does not require extra pay for holidays unless the hours push you over 40 in the week.']
    ]
  },
  {
    slug: 'self-employment-tax-calculator', widget: 'se', short: 'Self-employment tax', tag: 'Freelance',
    title: 'Self-Employment Tax Calculator 2026: 15.3% SE Tax Explained',
    desc: 'Estimate 2026 self-employment tax on freelance or 1099 income: Social Security, Medicare, the deductible half and quarterly amounts. Free SE tax calculator.',
    h1: 'Self-employment tax calculator (2026)',
    card: 'SE tax on 1099 income, with quarterly amounts.',
    how: `<p>Self-employment tax is Social Security and Medicare for people who work for themselves (IRS Schedule SE). It applies to 92.35% of net profit: 12.4% Social Security up to the 2026 wage base of $184,500 (minus any W-2 wages), plus 2.9% Medicare on all of it, plus 0.9% additional Medicare above $200,000 ($250,000 joint). Half of the SE tax is deductible when you work out income tax.</p>
<p>This is SE tax only. Federal and state income tax on the profit come on top; quarterly estimated payments (Form 1040-ES) should cover both.</p>`,
    faqs: [
      ['What is the self-employment tax rate for 2026?', '15.3% on 92.35% of net self-employment earnings: 12.4% Social Security up to $184,500 and 2.9% Medicare with no cap, plus 0.9% above $200,000 single.'],
      ['Do I pay self-employment tax if I also have a W-2 job?', 'Yes, but your W-2 wages count toward the Social Security wage base first. Enter them above so the 12.4% part stops at the right point.'],
      ['How much should I set aside for taxes as a freelancer?', 'Many freelancers set aside 25% to 30% of profit to cover SE tax plus federal and state income tax. Your bracket and state change that figure.']
    ]
  },
  {
    slug: 'pto-calculator', widget: 'pto', short: 'PTO accrual', tag: 'Hourly',
    title: 'PTO Calculator: PTO Accrual Per Pay Period and Per Hour',
    desc: 'Work out PTO accrual per pay period, per hour worked and per month from your yearly days off, plus your balance left and the dollar value of your PTO.',
    h1: 'PTO accrual calculator',
    card: 'Accrual per paycheck and per hour worked.',
    how: `<p>PTO hours per year = days off × hours per day. Accrual per pay period = yearly hours ÷ pay periods. Accrual per hour worked = yearly PTO hours ÷ hours worked in a year (for example 120 ÷ 2,080 = 0.0577 hours per hour).</p>`,
    faqs: [
      ['How do you calculate PTO accrual per pay period?', 'Divide yearly PTO hours by the number of pay periods. 15 days × 8 hours = 120 hours; 120 ÷ 26 = 4.62 hours each biweekly paycheck.'],
      ['Do I get paid for unused PTO when I leave?', 'It depends on your state and employer policy. California, Colorado, Massachusetts, Montana and a few others require payout of earned vacation; many states leave it to the written policy.'],
      ['Is PTO taxed?', 'Yes. PTO pay is regular wages and is taxed like any other paycheck. A large payout at the end of a job may be withheld at the 22% supplemental rate.']
    ]
  },
  {
    slug: 'coast-fire-calculator', widget: 'coast', short: 'Coast FIRE', tag: 'FIRE',
    title: 'Coast FIRE Calculator: Have You Saved Enough to Stop Saving?',
    desc: 'Find your Coast FIRE number: how much you need invested today so growth alone reaches your retirement target. Adjust age, spending, returns and withdrawal rate.',
    h1: 'Coast FIRE calculator',
    card: 'The amount that grows to retirement on its own.',
    how: `<p>FIRE number = yearly retirement spending ÷ safe withdrawal rate (25× spending at 4%). Coast FIRE number = FIRE number ÷ (1 + real return)<sup>years to retirement</sup>. Once your investments reach it, you could stop adding to retirement and only cover current costs, and growth would still reach the target by your retirement age.</p>
<p>Use a real (after-inflation) return so the result is in today's dollars. 5% to 7% real is a common long-run assumption for a stock-heavy portfolio; lower it to be cautious.</p>`,
    faqs: [
      ['What is Coast FIRE?', 'Coast FIRE means you have invested enough that, without adding more, it will grow to your full retirement number by your chosen retirement age. You still work to pay current bills, but you can stop saving for retirement.'],
      ['What return should I use?', 'Use a real return, after inflation. Many planners use 4% to 7% for a diversified stock-heavy portfolio. Results are very sensitive to this number, so try a cautious case.'],
      ['Is the 4% rule safe?', 'The 4% rule comes from historical US studies of 30-year retirements. For early retirees with 40+ years ahead, many use 3.25% to 3.75% for a larger safety margin.']
    ]
  },
  {
    slug: 'fire-calculator', widget: 'fire', short: 'FIRE', tag: 'FIRE',
    title: 'FIRE Calculator: Your FIRE Number and Years to Retire Early',
    desc: 'Calculate your FIRE number from yearly spending, then how many years of saving it takes to reach it. Includes Lean and Fat FIRE targets. Free FIRE calculator.',
    h1: 'FIRE calculator: financial independence, retire early',
    card: 'Your FIRE number and the years to reach it.',
    how: `<p>Your FIRE number is the portfolio that can fund your spending indefinitely: spending ÷ withdrawal rate. The calculator then grows your current savings at the real return you choose and adds your yearly savings until the balance reaches the target.</p>`,
    faqs: [
      ['How do I calculate my FIRE number?', 'Multiply your expected yearly spending in retirement by 25 (the 4% rule). $50,000 a year needs $1.25 million.'],
      ['What are Lean FIRE and Fat FIRE?', 'Lean FIRE aims for a minimal budget, shown here as 70% of your spending. Fat FIRE allows a comfortable cushion, shown as 150%.'],
      ['What savings rate do I need for FIRE?', 'Savings rate matters more than income. Saving 50% of take-home pay reaches FIRE in roughly 17 years at a 5% real return; 25% takes over 30 years.']
    ]
  },
  {
    slug: 'cd-calculator', widget: 'cd', short: 'CD', tag: 'Savings',
    title: 'CD Calculator: Certificate of Deposit Interest and Maturity Value',
    desc: 'Calculate how much a certificate of deposit earns: maturity value and interest for any APY and term in months, plus the tax on interest. Free CD calculator.',
    h1: 'CD calculator',
    card: 'Maturity value and interest for any CD.',
    how: `<p>Maturity value = deposit × (1 + APY)<sup>months ÷ 12</sup>. APY already includes compounding, so the result does not depend on how often the bank compounds. CD interest is taxed as ordinary income in the year it is credited, even if you leave it in the CD.</p>`,
    faqs: [
      ['How much does a $10,000 CD earn in a year?', 'At 4.00% APY it earns $400. At 3.50% APY, $350.'],
      ['Is CD interest taxable?', 'Yes, as ordinary income at your federal and state rate. Banks send Form 1099-INT for $10 or more of interest. CDs inside an IRA grow tax-deferred.'],
      ['What happens if I withdraw early?', 'Most banks charge an early withdrawal penalty, often a few months of interest. Check the terms before you open the CD.']
    ]
  },
  {
    slug: 'debt-snowball-calculator', widget: 'snowball', short: 'Debt snowball', tag: 'Debt',
    title: 'Debt Snowball Calculator: Payoff Date and Snowball vs Avalanche',
    desc: 'Enter up to 5 debts to see your debt-free date with the snowball method, the payoff order, and how much interest the avalanche method would save instead.',
    h1: 'Debt snowball calculator',
    card: 'Payoff date, order and snowball vs avalanche.',
    how: `<p>The snowball method pays the minimum on every debt and puts all extra money on the smallest balance. When it is gone, its payment rolls into the next smallest. The avalanche method targets the highest interest rate first, which usually costs less interest. The calculator runs both month by month with interest charged monthly at APR ÷ 12.</p>`,
    faqs: [
      ['Is the snowball or avalanche method better?', 'Avalanche saves the most interest. Snowball pays off whole debts sooner, which many people find easier to stick with. The calculator shows the dollar gap so you can decide.'],
      ['How much extra should I pay each month?', 'Any steady amount helps. Even $100 a month on top of minimums can cut years and thousands of dollars of interest from credit card debt.'],
      ['Should I include my mortgage?', 'Usually not. The snowball is meant for consumer debts like cards, personal loans and car loans.']
    ]
  },
  {
    slug: 'money-market-calculator', widget: 'mm', short: 'Money market', tag: 'Savings',
    title: 'Money Market Calculator: Interest on a Money Market Account',
    desc: 'Estimate the growth of a money market account or high-yield savings account with monthly deposits: final balance and total interest at any APY over time.',
    h1: 'Money market calculator',
    card: 'Balance and interest with monthly deposits.',
    how: `<p>The balance grows monthly at the rate equivalent to your APY ((1 + APY)<sup>1/12</sup> − 1), and each monthly deposit is added at the end of the month. Money market account rates change with the market, so treat the result as a projection, not a promise.</p>`,
    faqs: [
      ['Is a money market account the same as a money market fund?', 'No. A money market account is a bank deposit, FDIC-insured up to $250,000. A money market fund is an investment sold by brokers; it is not FDIC-insured.'],
      ['How often is money market interest paid?', 'Most banks compound daily and credit interest monthly. APY already includes that compounding.'],
      ['Is money market interest taxable?', 'Yes, as ordinary income, reported on Form 1099-INT (accounts) or 1099-DIV (funds).']
    ]
  },
  {
    slug: 'income-tax-calculator', widget: 'incometax', short: 'Income tax and refund', tag: 'Tax',
    title: 'Income Tax Calculator 2026: Federal and State Refund Estimator',
    desc: 'Estimate your 2026 federal and state income tax, and whether you get a refund or owe, from your W-2. Includes the new tips, overtime and senior deductions.',
    h1: 'Income tax calculator: will you get a refund or owe?',
    card: 'Federal + state tax for the year, and your refund or bill.',
    how: `<p>Enter your W-2 wages (box 1), the federal tax already withheld (box 2) and the state tax withheld (box 17). The calculator builds a simplified 2026 Form 1040: income, minus the standard deduction (or your itemized total if it is bigger), minus the new One Big Beautiful Bill deductions for tips, overtime, car loan interest and age 65+. It applies the 2026 brackets and the child tax credit, including the refundable part.</p>
<p>Your state return uses the same income with your state's 2026 brackets, deductions and exemptions. Refund = tax withheld and paid minus tax owed. A negative number means you owe.</p>
<p>Not modeled: the alternative minimum tax, the net investment income tax, education and child care credits, and capital gains rates. If those apply to you, treat this as a first estimate.</p>`,
    faqs: [
      ['How do I know if I will get a tax refund?', 'Add up the federal tax withheld on all your W-2s (box 2) and any estimated payments. If that is more than your total tax for the year, the difference comes back as a refund. This calculator does that comparison for federal and state tax at the same time.'],
      ['Why is my refund smaller this year?', 'Common reasons: a raise or bonus pushed more income into a higher bracket, a second job that withholds as if it were your only job, or a W-4 change. The new 2025 to 2028 deductions for tips, overtime and seniors can make refunds larger if your W-4 did not account for them.'],
      ['Do I pay state tax on my tips and overtime?', 'Usually yes. The tips and overtime deductions are federal. Only a few states have copied them, so this calculator does not apply them to state tax.'],
      ['What is the difference between withholding and tax owed?', 'Withholding is an advance payment taken from each paycheck. Tax owed is the real bill worked out on your return. Your refund or balance due is the gap between the two.']
    ]
  },
  {
    slug: '401k-calculator', widget: 'k401', short: '401(k) paycheck impact', tag: 'Paycheck',
    title: '401(k) Calculator: Paycheck Impact and Retirement Balance (2026)',
    desc: 'See what a 401(k) contribution really costs per paycheck after the tax savings, your employer match, and how big your balance could grow by retirement.',
    h1: '401(k) calculator: what it costs per paycheck, and what it grows to',
    card: 'What 6% really costs per paycheck, plus your match.',
    how: `<p>A traditional 401(k) contribution comes out before federal income tax (and before state tax everywhere except Pennsylvania), so it lowers your take-home by less than the amount you save. The calculator runs your paycheck twice, with and without the contribution, and shows the real difference.</p>
<p>The growth projection adds your contribution and your employer match every year, raises your salary by the rate you choose, caps contributions at the 2026 limit ($24,500, plus $8,000 catch-up at 50+ or $11,250 at ages 60 to 63) and compounds at your expected return. Results are in future dollars.</p>`,
    faqs: [
      ['How much will a 401(k) contribution reduce my paycheck?', 'Less than the contribution. If you are in the 22% federal bracket and pay 5% state tax, every $100 you put in lowers take-home by about $73. Social Security and Medicare still apply to 401(k) money.'],
      ['How much should I put in my 401(k)?', 'At least enough to get the full employer match, because the match is an instant return. Many planners suggest saving 10% to 15% of pay in total, counting the match.'],
      ['What is the 401(k) limit for 2026?', '$24,500 of your own contributions. At age 50 and over you can add $8,000, and at ages 60 to 63 the catch-up is $11,250. Employer contributions do not count toward your $24,500.'],
      ['Should I choose Roth or traditional?', 'Traditional saves tax now; Roth saves tax later. A Roth contribution lowers your paycheck by the full amount, because it comes out after tax. If you expect a higher tax rate in retirement, Roth often wins.']
    ]
  },
  {
    slug: 'commission-calculator', widget: 'commission', short: 'Commission after tax', tag: 'Paycheck',
    title: 'Commission Calculator: Commission Pay and Take-Home After Tax',
    desc: 'Calculate flat or tiered commission on your sales, then see the check after federal 22% withholding, FICA and state tax, and your total pay for the year.',
    h1: 'Commission calculator, with take-home after tax',
    card: 'Flat or tiered commission, and the check after tax.',
    how: `<p>Enter your sales and either one flat rate or up to three tiers (for example 5% on the first $50,000, 8% on the next $50,000 and 10% above that). The calculator adds up the commission tier by tier.</p>
<p>Commission paid separately from salary is a supplemental wage, so employers usually withhold federal tax at a flat 22%, plus Social Security, Medicare and state tax. The calculator shows that check and the tax you will really owe on it at your bracket when you file.</p>`,
    faqs: [
      ['How is commission taxed?', 'Commission is ordinary income. Paid with your salary, it is withheld like salary. Paid separately, most employers withhold a flat 22% federal tax plus FICA and state tax. On your return it is taxed at your normal bracket.'],
      ['What is a tiered commission?', 'A plan where the rate rises as you sell more: for example 5% on the first $50,000 of sales and 8% on everything above. Only the sales inside each tier earn that tier\'s rate.'],
      ['Is commission taxed more than salary?', 'No. It can look that way because of the 22% flat withholding, but the tax you owe is the same as on salary. Any extra withholding comes back as a refund.']
    ]
  },
  {
    slug: 'budget-calculator', widget: 'budget', short: 'Budget from take-home', tag: 'Salary',
    title: 'Budget Calculator: 50/30/20 Budget From Your Real Take-Home Pay',
    desc: 'Build a monthly budget from your real after-tax pay in your state, not a guessed tax rate. Compare your spending with the 50/30/20 rule and see what is left.',
    h1: 'Budget calculator built on your real take-home pay',
    card: '50/30/20 budget starting from your real net pay.',
    how: `<p>Most budget tools ask you to guess your tax rate. This one starts from your salary and state, works out your 2026 take-home pay with the same engine as our paycheck calculator, and divides it by 12.</p>
<p>Enter your monthly spending. The calculator groups it into needs (housing, utilities, groceries, transport, insurance, minimum debt payments), wants (eating out, fun, subscriptions) and savings, and compares each group with the 50/30/20 rule: 50% of take-home for needs, 30% for wants, 20% for savings and extra debt payments.</p>`,
    faqs: [
      ['What is the 50/30/20 rule?', 'A simple budget split of after-tax income: 50% for needs, 30% for wants and 20% for savings and paying down debt. It is a starting point, not a law. In high-rent cities needs often take 60% or more.'],
      ['How much rent can I afford on my salary?', 'A common guide is 30% of gross income, but a safer one is about a third of take-home pay. On $60,000 in Texas that is roughly $1,400 a month. This calculator shows the share your rent takes of real take-home.'],
      ['Should I budget on gross or net pay?', 'Net. You can only spend what reaches your bank account, after taxes, 401(k) and benefits.']
    ]
  },
  {
    slug: 'marriage-tax-calculator', widget: 'marriage', short: 'Marriage tax penalty', tag: 'Tax',
    title: 'Marriage Tax Calculator 2026: Penalty or Bonus, Federal and State',
    desc: 'See whether getting married raises or lowers your 2026 federal and state income tax: two single returns vs married filing jointly vs married filing separately.',
    h1: 'Marriage tax calculator: penalty or bonus?',
    card: 'Single vs married joint vs separate, with state tax.',
    how: `<p>Enter each partner's income. The calculator works out the 2026 federal and state income tax three ways: as two single filers (head of household for the partner who claims the children), married filing jointly, and married filing separately.</p>
<p>A <b>marriage bonus</b> usually happens when one partner earns much more than the other: joint brackets are twice as wide, so the higher income falls into lower brackets. A <b>marriage penalty</b> can appear when both earn high, similar incomes, and in some states whose joint brackets are not twice the single ones.</p>
<p>Married filing separately is rarely cheaper, and it rules out the new tips, overtime and senior deductions, but it can make sense for income-driven student loan payments or to keep finances apart.</p>`,
    faqs: [
      ['Is there a marriage penalty in 2026?', 'For most couples, no: federal joint brackets are exactly double the single ones up to the 35% bracket. A penalty mainly hits very high earners (the 37% bracket starts at $768,700 joint, not double $640,600), couples who lose head of household status, and residents of some states.'],
      ['Should we file jointly or separately?', 'Jointly saves money for most couples. Separately can help when one spouse has large medical bills, or for income-driven student loan repayment. This calculator shows both.'],
      ['Does marriage affect state taxes?', 'Yes. States set their own married brackets. Where joint brackets are less than double the single ones, two similar earners can pay more after marrying.']
    ]
  }
];

// Paycheck guide (pay stub line translator)
export const STUB_LINES = [
  ['Gross pay', 'Everything you earned in the period before anything comes out: salary or hours × rate, overtime, bonuses, commissions, PTO.'],
  ['Fed income tax / FITW / FIT', 'Federal income tax withheld, worked out from your W-4 and IRS Publication 15-T. It is a prepayment: the real tax is settled on your Form 1040.'],
  ['FICA / OASDI / SS', 'Social Security: 6.2% of wages up to $184,500 in 2026. Your employer pays another 6.2%.'],
  ['MED / MEDI / Medicare', 'Medicare: 1.45% of all wages, plus 0.9% on wages above $200,000. Your employer also pays 1.45%.'],
  ['SIT / State tax', 'State income tax withheld, based on your state withholding form (or your W-4 in some states).'],
  ['SDI / CASDI / VPDI', 'State disability insurance: California (1.3% in 2026), New Jersey, New York, Rhode Island and Hawaii. "VPDI" means a private plan your employer chose instead.'],
  ['FLI / PFL / PFML', 'Paid family (and medical) leave premium, required in states such as New York, New Jersey, Massachusetts, Washington, Oregon, Colorado, Connecticut, Minnesota and Maine.'],
  ['SUI / UI-WF / UC', 'Employee unemployment insurance. Only Alaska, New Jersey and Pennsylvania take it from workers.'],
  ['Local / City / EIT / OPT', 'City, county or school district tax: for example New York City, Maryland counties, Pennsylvania earned income tax, Ohio city tax or Denver\'s occupational privilege tax.'],
  ['401(k) / 403(b) / 457', 'Pre-tax retirement savings. Lowers federal and most state income tax, but not Social Security or Medicare. A "Roth 401(k)" line is after-tax.'],
  ['Medical / Dental / Vision / Sec 125', 'Health premiums through a cafeteria (Section 125) plan. Usually pre-tax for income tax and FICA.'],
  ['HSA / FSA', 'Pre-tax health savings or flexible spending account contributions.'],
  ['Net pay', 'What reaches your bank account: gross pay minus every line above.'],
  ['YTD', 'Year to date: the running total since January 1. Check it against your final stub when your W-2 arrives.']
];
