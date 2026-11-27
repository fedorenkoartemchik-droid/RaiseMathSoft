// Sources, quizzes and real-company facts for lessons 2–9. Every figure a lesson shows comes from a source listed
// for that lesson; lessons.test.ts checks each cited id is listed and each listed source is cited.
import type { LessonSource, QuizQ } from "./lessons"

const S = (id: string, label: string, url: string): LessonSource => ({ id, label, url })
const CRV = S("crv", "CRV, Startup runway: how to calculate it, extend it and time your raise", "https://www.crv.com/content/startup-runway")
const PLACED = S("placed1", "Republic Europe (Seedrs), Placed App campaign page: funding history", "https://europe.republic.com/placed-app1")

// ---- Lesson 2: How long will the money last once you hire? ----
export const L2_SOURCES: LessonSource[] = [
  S("ss2026", "Grupo 2000, Bases y tipos de cotización 2026 (employer rates, Régimen General)", "https://www.grupo2000.es/category/bases-y-tipos-de-cotizacion-2026/"),
  S("pg", "Paul Graham, Default Alive or Default Dead? (Oct 2015)", "https://paulgraham.com/aord.html"),
  CRV,
  S("fastTC", "TechCrunch, 5 Apr 2022: Fast shuts doors after slow growth, high burn precluded fundraising options", "https://techcrunch.com/2022/04/05/fast-shuts-doors-after-slow-growth-high-burn-precluded-fundraising-options/"),
  S("fastFF", "Fintech Futures, Apr 2022: Stripe-backed one-click checkout fintech Fast folds", "https://www.fintechfutures.com/fintech/stripe-backed-one-click-checkout-fintech-fast-folds"),
  S("fastBoB", "Business of Business: where Fast started to fall behind", "https://www.businessofbusiness.com/articles/where-fast-started-to-fall-behind-the-one-click-checkout-app-showed-problems-as-early-as-january/"),
  S("fastDU", "The Daily Upside: Stripe-backed checkout startup Fast is checking out", "https://www.thedailyupside.com/technology/big-tech/stripe-backed-checkout-startup-fast-is-checking-out/"),
]
export const FAST = { raised: 124_000_000, burn: 10_000_000, revenue2021: 600_000, staff: 400 }
export const L2_QUIZ: QuizQ[] = [
  { q: "You hire one person in Spain at €3,000 gross a month. Roughly what does that cost the company each month?", answer: 1, options: [
    { text: "€3,000", why: "That's the salary only. The employer also pays social security on top." },
    { text: "About €3,900", why: "Correct! Employer social security is about 30.65% on a standard contract: €3,000 × 1.3065 ≈ €3,920." },
    { text: "About €4,500", why: "Too high: the employer rate is about 30.65%, not 50%." },
    { text: "About €2,100", why: "That's closer to what the employee takes home, not what the company pays." },
  ] },
  { q: "You have €200k, spend €20k a month and bring in €10k a month, with no growth. How long does the money last?", answer: 1, options: [
    { text: "10 months", why: "That's €200k ÷ €20k: it ignores the revenue." },
    { text: "20 months", why: "Correct! Net burn = €20k − €10k = €10k. €200k ÷ €10k = 20 months." },
    { text: "About 7 months", why: "Check the burn: €20k − €10k = €10k a month." },
    { text: "It never runs out", why: "You still lose €10k a month, so it does." },
  ] },
  { q: "What does \"default alive\" mean?", answer: 0, options: [
    { text: "On today's spend and growth, revenue catches spend before the money runs out", why: "Correct! That's Paul Graham's test: if nothing changes, do you get to profitability in time?" },
    { text: "You're profitable today", why: "Profitable is safer still, but default alive only asks whether you'll get there in time." },
    { text: "You raised money recently", why: "Cash buys time, but if revenue never catches spend you're still default dead." },
    { text: "Revenue grows 10% a month", why: "Growth helps, but whether it's enough depends on your cash and spend." },
  ] },
  { q: "Fast raised about $124M and burned about $10M a month. Roughly how long would all of that money last?", answer: 0, options: [
    { text: "About a year", why: "Correct! $124M ÷ $10M ≈ 12 months. Its revenue, about $50k a month, barely changed that." },
    { text: "About 10 years", why: "That's $124M ÷ $1M. The burn was $10M a month." },
    { text: "About 3 months", why: "$124M ÷ $10M is about 12, not 3." },
    { text: "About 5 years", why: "At $10M a month, $124M lasts about a year." },
  ] },
  { q: "Your runway is 18 months. You plan two hires starting in month 6. What happens?", answer: 0, options: [
    { text: "Runway gets shorter: from month 6 cash falls faster", why: "Correct! Each hire adds salary plus employer tax to every month from their start date." },
    { text: "Nothing changes until they're paid", why: "They are paid from month 6, so every month after that costs more." },
    { text: "Runway gets longer", why: "Only if the hires bring in more revenue than they cost, and quickly." },
    { text: "Only revenue changes runway", why: "Runway depends on spend as much as revenue." },
  ] },
  { q: "Revenue is €5k a month and grows 10% a month. Spend stays at €20k. Roughly when does revenue catch spend?", answer: 1, options: [
    { text: "In about 4 months", why: "Growth compounds, but €5k needs to quadruple. At 10% a month that takes about 15 months." },
    { text: "In about 15 months", why: "Correct! €5k × 1.1ⁿ = €20k means 1.1ⁿ = 4, so n ≈ 14.5 months." },
    { text: "In about 40 months", why: "That would be growth of about 3.5% a month." },
    { text: "Never", why: "At 10% a month, revenue quadruples in about 15 months." },
  ] },
]

// ---- Lesson 3: What valuation can you ask for? ----
export const L3_SOURCES: LessonSource[] = [
  S("pitchbook", "PitchBook, European VC Valuations Report, Q1 2025", "https://files.pitchbook.com/website/files/pdf/Q1_2025_European_VC_Valuations_Report_19303.pdf"),
  S("ycsafe", "Y Combinator, Post-Money SAFE User Guide", "https://bookface-static.ycombinator.com/assets/ycdc/SAFE%20User%20Guide-a47c6588327d73aa2799e61ed7c2cae9f1a0ee9acfa9c43b62039dc06e715832.pdf"),
  PLACED,
  S("placed3", "Republic Europe (Seedrs), Placed App campaign: £2.5M pre-money round", "https://europe.republic.com/placedapp3"),
  S("placedTech", "tech.eu, 24 Nov 2022: Placed App banks £4 million", "https://tech.eu/2022/11/24/placed-app-banks-ps4-million-to/"),
]
/** Placed App's published pre-money valuations on Seedrs / Republic Europe, oldest first. */
export const PLACED_ROUNDS = [
  { label: "Earlier round", pre: 1_999_109, src: "placed1" },
  { label: "Earlier round", pre: 2_500_000, src: "placed3" },
  { label: "May 2021", pre: 6_000_917, raise: 916_067, sold: 0.1324, src: "placed1" },
  { label: "Dec 2022", pre: 13_497_211, raise: 4_053_772, sold: 0.231, src: "placed1" },
]
export const L3_QUIZ: QuizQ[] = [
  { q: "An investor puts $500k into a post-money SAFE with a $5M valuation cap. What do they own?", answer: 0, options: [
    { text: "10%", why: "Correct! Post-money SAFE: ownership = investment ÷ post-money cap = $0.5M ÷ $5M = 10%." },
    { text: "About 9.1%", why: "That's $0.5M ÷ $5.5M, treating the cap as pre-money. Today's standard SAFE uses a post-money cap." },
    { text: "About 11.1%", why: "That's $0.5M ÷ $4.5M. Divide by the cap itself." },
    { text: "50%", why: "Check the zeros: $0.5M ÷ $5M is one tenth." },
  ] },
  { q: "Placed App raised £916k at a £6.0M pre-money in May 2021. Roughly what did it sell?", answer: 0, options: [
    { text: "About 13%", why: "Correct! £0.916M ÷ (£6.0M + £0.916M) = 13.2%, matching the 13.24% on its campaign page." },
    { text: "About 15%", why: "That's £0.916M ÷ £6.0M, dividing by the pre-money." },
    { text: "About 6%", why: "Too low: £0.916M is over an eighth of £6.9M." },
    { text: "About 87%", why: "87% is what the earlier owners kept." },
  ] },
  { q: "Placed App's pre-money went from £6.0M (2021) to £13.5M (2022). What best explains that?", answer: 1, options: [
    { text: "It raised a bigger round", why: "Round size doesn't set the price. What the company had proven did." },
    { text: "It had grown and won enterprise customers", why: "Correct! Its 2022 backers pointed to strong growth and several enterprise clients." },
    { text: "Crowdfunding always prices higher", why: "The 2022 round was led by venture firms, not only the crowd." },
    { text: "Valuations are random", why: "There's judgement involved, but proof moves the price most." },
  ] },
  { q: "You sign two post-money SAFEs: $300k at a $6M cap and $200k at an $8M cap. What have you sold in total?", answer: 0, options: [
    { text: "7.5%", why: "Correct! $0.3M ÷ $6M = 5%, plus $0.2M ÷ $8M = 2.5%." },
    { text: "About 8.3%", why: "That's $0.5M ÷ $6M, pricing both at the lower cap." },
    { text: "5%", why: "That's the first SAFE only." },
    { text: "10%", why: "Work each SAFE on its own cap, then add them." },
  ] },
  { q: "You want to raise €400k and sell no more than 15%. What's the lowest post-money valuation you can accept?", answer: 0, options: [
    { text: "About €2.67M", why: "Correct! Post-money = raise ÷ share sold = €0.4M ÷ 0.15 ≈ €2.67M." },
    { text: "About €2.27M", why: "That's the matching pre-money (€2.67M − €0.4M), not the post-money." },
    { text: "€6M", why: "At €6M you'd sell only about 6.7%." },
    { text: "€600k", why: "At €600k post-money you'd be selling two thirds of the company." },
  ] },
  { q: "In early 2025, what was the median pre-money valuation of a European seed round?", answer: 0, options: [
    { text: "€5.6M", why: "Correct! PitchBook's European figure for early 2025." },
    { text: "€2.4M", why: "That was the pre-seed median." },
    { text: "€56M", why: "Ten times too high for a seed round." },
    { text: "€560k", why: "Ten times too low." },
  ] },
]

// ---- Lesson 4: Who will own what after a few rounds? ----
export const L4_SOURCES: LessonSource[] = [
  S("cartaSeed", "Carta, Founder Ownership Report 2026 (summary)", "https://carta.com/uk/en/data/founder-ownership-2026/"),
  S("cartaFull", "Carta, 2026 Founder Ownership Report (full report)", "https://carta.com/sg/en/data/founder-ownership-2026-full-report/"),
  S("cartaC", "Carta, 2026 Founder Ownership Report: Series C employee pool vs founders", "https://carta.com/data/founder-ownership-2026-full-report/"),
  PLACED,
]
export const CARTA_OWNERSHIP = { afterSeed: 0.56, afterA: 0.36, poolSeed: 0.121, poolC: 0.168, foundersC: 0.161 }
export const L4_QUIZ: QuizQ[] = [
  { q: "Founders own 100%. They raise €1M at a €4M pre-money with no option pool. What do they own after?", answer: 0, options: [
    { text: "80%", why: "Correct! Investors get €1M ÷ €5M = 20%; founders keep 80%." },
    { text: "75%", why: "That's dividing by the pre-money: 1 − €1M ÷ €4M." },
    { text: "20%", why: "20% is what the investors get." },
    { text: "96%", why: "Too high: €1M buys a fifth of a €5M company." },
  ] },
  { q: "Same round, but the investor wants a 10% option pool created before the round. What do the founders own after?", answer: 0, options: [
    { text: "70%", why: "Correct! Investors 20%, pool 10% of the post-money, founders the remaining 70%." },
    { text: "72%", why: "That's 80% × 90%, as if the pool came after the round. Created before, it all comes out of the founders." },
    { text: "80%", why: "The pool has to come from someone: before the round, that's the founders." },
    { text: "60%", why: "Investors 20% plus pool 10% leaves 70%, not 60%." },
  ] },
  { q: "On Carta, what does the median founding team own after its Series A?", answer: 1, options: [
    { text: "About 56%", why: "That's the median after the seed round." },
    { text: "About 36%", why: "Correct! Carta's 2026 report: about 56% after seed, falling to about 36% by Series A." },
    { text: "About 16%", why: "That's closer to the median after Series C." },
    { text: "Over 50%", why: "The median is well under half by then: about 36%." },
  ] },
  { q: "Placed App sold 13.24% in 2021, then 23.10% in 2022. What did the earlier owners keep across both rounds?", answer: 0, options: [
    { text: "About 66.7%", why: "Correct! 86.76% × 76.90% = 66.7%. Dilution multiplies; it doesn't add." },
    { text: "About 63.7%", why: "That's 100% − 13.24% − 23.10%. Each round dilutes what's left, so you multiply." },
    { text: "About 76.9%", why: "That's after the second round only." },
    { text: "About 86.8%", why: "That's after the first round only." },
  ] },
  { q: "What is an option pool?", answer: 0, options: [
    { text: "Shares set aside for future staff, usually carved out before a round", why: "Correct! And when it's carved out before the round, the existing owners, mostly founders, pay for it." },
    { text: "The money investors put in", why: "That's the round itself." },
    { text: "A cash bonus fund", why: "It's shares (options on shares), not cash." },
    { text: "Something that only matters at IPO", why: "It changes your stake from the very first round that sets one up." },
  ] },
  { q: "At Series C, Carta's medians show employees' pool at 16.8% and founders at 16.1%. What does that tell you?", answer: 0, options: [
    { text: "By then the team owns more than the founders", why: "Correct! Each round tops up the pool, so over time it overtakes the founders' stake." },
    { text: "Founders lost control at seed", why: "After seed the median founding team still holds over half." },
    { text: "Pools shrink over time", why: "They grow: about 12% at seed, about 17% by Series C." },
    { text: "Investors own under 20%", why: "Founders and the pool hold about a third together; most of the rest sits with investors." },
  ] },
]

// ---- Lesson 5: Does each customer make you money? ----
export const L5_SOURCES: LessonSource[] = [
  S("skok", "David Skok (Matrix Partners), SaaS Metrics 2.0", "https://www.forentrepreneurs.com/saas-metrics-2/"),
  S("skokDef", "David Skok, SaaS Metrics 2.0: detailed definitions", "https://forentrepreneurs.com/saas-metrics-2-definitions-2/"),
  S("nextview", "NextView Ventures, What a VC thinks of Blue Apron's S-1 (2017)", "https://nextview.vc/blog/what-a-vc-thinks-of-blue-aprons-s-1/"),
  S("fbn", "Food Business News, Blue Apron hopes IPO delivers (2017)", "https://www.foodbusinessnews.net/articles/9429-blue-apron-hopes-i-p-o-delivers?page=2"),
  S("fool", "The Motley Fool, Mar 2018: Blue Apron's biggest challenge is getting worse", "https://www.fool.com/investing/2018/03/08/blue-aprons-biggest-challenge-is-getting-worse.aspx"),
]
export const BLUE_APRON = { cac: 94, rev6m2016: 387, recentCac: 463 }
export const L5_QUIZ: QuizQ[] = [
  { q: "You spend €2,000 on marketing in a month and win 40 customers. What's your CAC?", answer: 0, options: [
    { text: "€50", why: "Correct! CAC = marketing spend ÷ new customers = €2,000 ÷ 40." },
    { text: "€80", why: "Check the division: €2,000 ÷ 40 = €50." },
    { text: "€2,000", why: "That's the total spend, not the cost per customer." },
    { text: "€40", why: "40 is the number of customers." },
  ] },
  { q: "Customers pay €20 a month, your gross margin is 75%, and 5% leave each month. What's the LTV?", answer: 0, options: [
    { text: "€300", why: "Correct! LTV = €20 × 75% ÷ 5% = €15 ÷ 0.05 = €300." },
    { text: "€400", why: "That's €20 ÷ 5%: it counts revenue, not the profit you keep." },
    { text: "€15", why: "That's one month's gross profit." },
    { text: "€75", why: "Check the formula: monthly gross profit ÷ monthly churn." },
  ] },
  { q: "CAC is €60 and each customer brings €15 of gross profit a month. How long until you earn the CAC back?", answer: 0, options: [
    { text: "4 months", why: "Correct! Months to recover CAC = €60 ÷ €15 = 4. Well under Skok's 12-month line." },
    { text: "15 months", why: "That's the monthly profit, not the months." },
    { text: "60 months", why: "Divide CAC by the monthly gross profit." },
    { text: "A quarter of a month", why: "That's €15 ÷ €60, upside down." },
  ] },
  { q: "Your LTV is €300 and your CAC is €150. What should you do?", answer: 0, options: [
    { text: "Improve the ratio before spending more on growth", why: "Correct! 2× is below the 3× Skok suggests for a healthy business." },
    { text: "Spend more: every customer is profitable", why: "Each customer pays back, but the margin is thin. Growth would eat cash fast." },
    { text: "Nothing: the ratio doesn't matter", why: "It's one of the first things investors check." },
    { text: "Stop marketing completely", why: "The model works, it just needs to work better." },
  ] },
  { q: "Blue Apron's S-1 showed an average CAC of $94. What did the average hide?", answer: 0, options: [
    { text: "In the year before its IPO it spent about $463 per new customer", why: "Correct! The long-run average looked healthy while new customers had become about five times more expensive." },
    { text: "The real CAC was $9.40", why: "No, the issue went the other way." },
    { text: "$94 was profit per customer", why: "It was the cost to win a customer." },
    { text: "Nothing: it was the same every year", why: "It rose sharply as competition grew." },
  ] },
  { q: "4% of your customers leave each month. How long does the average customer stay?", answer: 0, options: [
    { text: "25 months", why: "Correct! Lifetime = 1 ÷ monthly churn = 1 ÷ 0.04 = 25 months." },
    { text: "4 months", why: "4% is the churn rate, not the lifetime." },
    { text: "96 months", why: "96% is the share that stays each month." },
    { text: "48 months", why: "That would need 2% monthly churn." },
  ] },
]

// ---- Lesson 6: Are you growing fast enough? ----
export const L6_SOURCES: LessonSource[] = [
  S("pgGrowth", "Paul Graham, Startup = Growth (Sep 2012)", "https://paulgraham.com/growth.html"),
  S("battery", "Neeraj Agrawal (Battery Ventures), Helping entrepreneurs triple, triple, double, double, double (2015)", "https://www.battery.com/helping-entrepreneurs-triple-triple-double-double-double-to-a-billion-dollar-company/"),
  S("barry16", "Nathan Barry, 2016 in review: the year I became a CEO", "https://nathanbarry.com/?p=3746"),
  S("barry15", "Nathan Barry, ConvertKit growth update, end of 2015", "https://nathanbarry.com/?p=3685"),
]
export const CONVERTKIT = { start2016: 98_000, end2016: 518_000, sep2015: 25_000, dec2015: 98_000 }
export const L6_QUIZ: QuizQ[] = [
  { q: "Your MRR is €10k. What's your ARR?", answer: 0, options: [
    { text: "€120k", why: "Correct! ARR = MRR × 12." },
    { text: "€10k", why: "That's one month." },
    { text: "€100k", why: "Twelve months, not ten." },
    { text: "€1.2M", why: "Check the zeros: €10k × 12 = €120k." },
  ] },
  { q: "Your MRR doubled in 3 months. What's that as a monthly growth rate?", answer: 0, options: [
    { text: "About 26%", why: "Correct! 2^(1/3) ≈ 1.26, so about 26% a month, compounding." },
    { text: "About 33%", why: "That's 100% ÷ 3, which ignores compounding." },
    { text: "100%", why: "That's the whole three months." },
    { text: "About 50%", why: "At 50% a month you'd more than triple in 3 months." },
  ] },
  { q: "Paul Graham calls 5–7% a week a good growth rate during YC. What is 5% a week per month?", answer: 0, options: [
    { text: "About 24%", why: "Correct! A month is about 4.3 weeks: 1.05^4.33 ≈ 1.24." },
    { text: "5%", why: "That's the weekly rate." },
    { text: "About 60%", why: "Too high: that would be about 11% a week." },
    { text: "About 12%", why: "Too low: that's under 3% a week." },
  ] },
  { q: "ConvertKit went from $98k to $518k MRR during 2016. What multiple is that for the year?", answer: 0, options: [
    { text: "About 5.3×", why: "Correct! $518k ÷ $98k ≈ 5.3, well above the \"triple\" of T2D3." },
    { text: "About 3×", why: "That's T2D3's first-year target, not ConvertKit's result." },
    { text: "About 2×", why: "It grew much faster than doubling." },
    { text: "About 10×", why: "$518k is about five times $98k." },
  ] },
  { q: "What does T2D3 stand for?", answer: 0, options: [
    { text: "Triple revenue two years running, then double it three years running", why: "Correct! Neeraj Agrawal's path for SaaS companies, from 2015." },
    { text: "Two founders, two rounds, three years", why: "Not quite: it's about annual revenue growth." },
    { text: "Target 2% churn, 3× LTV", why: "Those are unit-economics ideas, not T2D3." },
    { text: "Double every 3 months", why: "T2D3 is yearly: 3×, 3×, 2×, 2×, 2×." },
  ] },
  { q: "ARR is €240k and grows 10% a month. Roughly how long until €1M ARR?", answer: 0, options: [
    { text: "About 15 months", why: "Correct! €1M ÷ €240k ≈ 4.2, and 1.1ⁿ = 4.2 gives n ≈ 15." },
    { text: "About 8 months", why: "That would need about 20% a month." },
    { text: "About 42 months", why: "That's the pace at about 3.5% a month." },
    { text: "About 4 months", why: "Revenue needs to grow more than fourfold." },
  ] },
]

// ---- Lesson 7: What will the money buy? ----
export const L7_SOURCES: LessonSource[] = [
  CRV,
  S("kaldi", "Crowdfund Insider, Feb 2024: Kaldi secures £472,875 via Crowdcube", "https://www.crowdfundinsider.com/2024/02/221054-fintech-savings-app-kaldi-secures-472875-via-crowdcube/"),
  S("placedUse", "Pro Manchester, Nov 2022: Placed App secures £4m investment", "https://www.pro-manchester.co.uk/newsrooms/pioneering-tech-start-up-placed-app-secures-4m-investment/"),
  PLACED,
]
export const KALDI = { target: 635_000, pre: 8_167_325 }
export const L7_QUIZ: QuizQ[] = [
  { q: "You raise €600k, have no other cash and will burn €30k a month. How many months does that cover?", answer: 0, options: [
    { text: "20 months", why: "Correct! €600k ÷ €30k = 20." },
    { text: "18 months", why: "Check the division: €600k ÷ €30k = 20." },
    { text: "30 months", why: "That's the burn in thousands, not months." },
    { text: "6 months", why: "Far too short: €30k × 6 is only €180k." },
  ] },
  { q: "The round covers 20 months and your milestone takes 12. What does that leave you?", answer: 0, options: [
    { text: "8 months to raise again: tight, so trim the plan or raise more", why: "Correct! The usual advice is to open the next round with 12 to 18 months left." },
    { text: "Plenty of time", why: "Raising takes months; 8 left is already late." },
    { text: "Nothing to worry about until month 20", why: "By month 20 the money is gone." },
    { text: "You should raise at month 20", why: "You'd be raising with nothing in the bank." },
  ] },
  { q: "Monthly plan: team €20k, marketing €5k, product €5k. What share goes to the team?", answer: 0, options: [
    { text: "About 67%", why: "Correct! €20k ÷ €30k ≈ 67%. Normal for an early startup." },
    { text: "20%", why: "That's the team cost in thousands, not its share." },
    { text: "50%", why: "€20k is two thirds of €30k." },
    { text: "About 33%", why: "That's marketing and product together." },
  ] },
  { q: "Kaldi said its raise was to \"finish the app build\". Why is that a good use-of-funds line?", answer: 0, options: [
    { text: "It ties the money to one milestone investors can check", why: "Correct! A milestone tells investors what they'll see before the next round." },
    { text: "It sounds technical", why: "It works because it's specific, not because it's technical." },
    { text: "It avoids giving numbers", why: "Good plans give both: the milestone and what it costs." },
    { text: "Investors prefer apps", why: "Investors care what the money proves, whatever the product." },
  ] },
  { q: "Your plan counts revenue as flat even though you expect growth. Why do that?", answer: 0, options: [
    { text: "If growth comes late, you're still covered", why: "Correct! Growth then gives you extra months instead of a gap." },
    { text: "Investors require it", why: "It's prudence, not a rule." },
    { text: "Growth can't be planned", why: "You can plan it; you just shouldn't depend on it to survive." },
    { text: "It makes the raise smaller", why: "It makes the raise bigger, and safer." },
  ] },
  { q: "Burn is €30k a month and the raise is €600k. You add €10k a month of marketing. How many months does the raise cover now?", answer: 0, options: [
    { text: "15 months", why: "Correct! €600k ÷ €40k = 15, down from 20." },
    { text: "20 months", why: "The extra €10k a month shortens it." },
    { text: "60 months", why: "That's €600k ÷ €10k." },
    { text: "10 months", why: "Check: €600k ÷ €40k = 15." },
  ] },
]

// ---- Lesson 8: What if it goes wrong? ----
export const L8_SOURCES: LessonSource[] = [
  S("cnn", "CNN Business, 5 May 2020: Airbnb is laying off about 25% of its workforce", "https://amp.cnn.com/cnn/2020/05/05/tech/airbnb-layoffs"),
  S("sangle", "SiliconANGLE, 5 May 2020: Airbnb to lay off 1,900 employees, 25% of staff", "https://siliconangle.com/2020/05/05/airbnb-lay-off-1900-staff-members-amid-covid-19-pandemic/"),
  CRV,
]
export const AIRBNB = { laidOff: 1_900, staff: 7_500, raisedApr2020: 2_000_000_000 }
export const L8_QUIZ: QuizQ[] = [
  { q: "You have €240k, spend €30k and earn €20k a month. In your worst case revenue halves. What's your worst-case runway?", answer: 0, options: [
    { text: "12 months", why: "Correct! Worst-case burn = €30k − €10k = €20k. €240k ÷ €20k = 12." },
    { text: "24 months", why: "That's the base case: €240k ÷ €10k." },
    { text: "8 months", why: "That would need a €30k burn: revenue falling to zero." },
    { text: "6 months", why: "Check the burn: €30k − €10k = €20k." },
  ] },
  { q: "Airbnb laid off about 1,900 of its 7,500 staff in May 2020. What share was that?", answer: 0, options: [
    { text: "About 25%", why: "Correct! 1,900 ÷ 7,500 ≈ 25%." },
    { text: "About 19%", why: "That's 1,900 ÷ 10,000." },
    { text: "About 40%", why: "Too high: 1,900 is about a quarter of 7,500." },
    { text: "About 4%", why: "That's 7,500 ÷ 1,900 read the wrong way." },
  ] },
  { q: "Why plan your worst case before anything goes wrong?", answer: 0, options: [
    { text: "Cuts and new money take months, so you need to know your trigger early", why: "Correct! If you only start when cash is low, you have no time to act." },
    { text: "Investors never ask about it", why: "They do, and a ready answer shows you understand your business." },
    { text: "Worst cases never happen", why: "In 2020 Airbnb expected its revenue to fall below half of 2019's." },
    { text: "So you can spend more in the best case", why: "The best case is for planning, not for spending ahead of it." },
  ] },
  { q: "You spend €50k a month, earn €10k and have €400k. You cut spend by 20%. What's your new runway?", answer: 0, options: [
    { text: "About 13 months", why: "Correct! New spend €40k, burn €30k. €400k ÷ €30k ≈ 13.3." },
    { text: "10 months", why: "That's before the cut: €400k ÷ €40k." },
    { text: "12 months", why: "Check the burn: €40k − €10k = €30k." },
    { text: "20 months", why: "That's €400k ÷ €20k: the cut is 20% of spend, not half the burn." },
  ] },
  { q: "What's the right way to use your best case?", answer: 0, options: [
    { text: "Plan what you'd do if it happens, but don't spend as if it already has", why: "Correct! Spend on the base case; let the best case be a bonus." },
    { text: "Hire for it now", why: "If it doesn't come, you've shortened your runway." },
    { text: "Show only the best case to investors", why: "Investors want to see you've thought about the bad case too." },
    { text: "Ignore it", why: "It helps to know what you'd do with more traction." },
  ] },
  { q: "In May 2020, what did Airbnb expect its 2020 revenue to be?", answer: 0, options: [
    { text: "Less than half of 2019's", why: "Correct! That's what its CEO wrote to staff." },
    { text: "About the same as 2019", why: "Travel had stopped; revenue was expected to more than halve." },
    { text: "Zero", why: "Bad, but not zero: less than half of 2019." },
    { text: "Double 2019's", why: "The opposite: it expected less than half." },
  ] },
]

// ---- Lesson 9: Should you take ENISA before equity? (and the funding planner) ----
export const L9_SOURCES: LessonSource[] = [
  S("enisaLines", "Tecnocim, 23 Mar 2026: ENISA loans in 2026, lines merged into Startups y Pymes (€25k–€1.5M, own funds at least equal to the loan)", "https://tecnociminnova.com/es/noticias/prestamos-enisa-requisitos"),
  S("enisaYoung", "Emprendedores, How to access an ENISA loan: founders under 40 need own funds of only 50%", "https://emprendedores.es/ayudas/financiacion/como-acceder-prestamo-enisa/"),
  S("enisaTerms", "ENISA, Startups y pymes line: €25k–€1.5M, up to 7 years, up to 2 years' grace, 0.5% fee", "https://www.enisa.es/servicios/financiacion/startups-y-pymes/"),
  S("enisaRate", "Extremadura Avante, Sep 2025, ENISA Startups y Pymes: Euribor + 4% or + 6% by rating; second tranche capped at 4.5–6.5%", "https://www.extremaduraavante.es/wp-content/uploads/2025/09/F_ENISA-STARTUPS-Y-PYMES.pdf"),
  S("euribor", "Banco de España, 3 Nov 2026: 1-year Euribor at 3.239% in October", "https://www.bde.es/f/webbe/GAP/Secciones/SalaPrensa/NotasInformativas/26/presbe2026-104.pdf"),
  S("enisaAvg", "Ministerio de Industria y Turismo, ENISA 2025 results (Jan 2026)", "https://www.mintur.gob.es/es-es/gabineteprensa/notasprensa/2026/documents/20260129%20np%20balance%20enisa.pdf"),
  S("neotec", "CDTI, 13 Apr 2026: NEOTEC 2026 call", "https://www.cdti.es/sites/default/files/2026-04/20260413_ndp_neotec_2026_1.pdf"),
  S("neotecTerms", "Extremadura Avante, NEOTEC 2026 summary: budget, advance and training", "https://www.extremaduraavante.es/wp-content/uploads/2026/04/F_Neotec-2026.pdf"),
  S("neotecRate", "CDTI, NEOTEC 2025 resolution: 70% up to €250k, 85% up to €325k", "https://www.cdti.es/sites/default/files/2025-12/resolucion_neotec_ndp.pdf"),
  S("neotecAge", "Tecnocim, CDTI Neotec 2026 guide: from 6 months to 3 years old", "https://tecnociminnova.com/es/noticias/cdti-neotec-startups"),
  S("autopilot", "CDTI, NEOTEC 2025 final resolution (list of grants)", "https://www.cdti.es/sites/default/files/2025-12/resolucion_definitiva_neotec_2025_firmado.pdf"),
  S("leyStartups", "La Moncloa, Startups Law: what it is and what it offers", "https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/transformacion-digital-y-funcion-publica/Paginas/2024/ley-startup-emprendimiento.aspx"),
]
export const ENISA_AVG_2025 = 179_364
export const AUTOPILOT = { budget: 432_300, grant: 335_000, training: 10_000 }
export const L9_QUIZ: QuizQ[] = [
  { q: "Your company has €60k of own funds. On ENISA's Startups y Pymes line, what's the most it will lend?", answer: 0, options: [
    { text: "€60k", why: "Correct! The rule is 1:1: own funds at least equal to the loan." },
    { text: "€120k", why: "That's the 50% rule of the old under-40 line, which ENISA no longer lists." },
    { text: "€1.5M", why: "€1.5M is the line's ceiling, but you'd need €1.5M of own funds to reach it." },
    { text: "€30k", why: "The ratio is 1:1, so €60k of own funds supports a €60k loan." },
  ] },
  { q: "Own funds are €20k and you're not raising yet. What can ENISA's Startups y Pymes line lend?", answer: 0, options: [
    { text: "Nothing yet", why: "Correct! 1:1 would give €20k, but the line starts at €25k. Raise first, then apply." },
    { text: "€20k", why: "That's the 1:1 rule, but it's under the line's €25k minimum." },
    { text: "€25k", why: "That's the minimum loan, and it needs €25k of own funds." },
    { text: "€40k", why: "That's the 50% rule of the old under-40 line, which ENISA no longer lists." },
  ] },
  { q: "Own funds are €50k. You raise €150k of equity. What can the Startups y Pymes line lend now?", answer: 0, options: [
    { text: "€200k", why: "Correct! Own funds become €200k, and the 1:1 rule lets ENISA match them, well under the €1.5M ceiling." },
    { text: "€50k", why: "That's before the round. New equity counts as own funds." },
    { text: "€150k", why: "Add the equity to what you already had: €50k + €150k." },
    { text: "€400k", why: "That's a 2:1 ratio. On this line it's 1:1, so €200k of own funds supports €200k." },
  ] },
  { q: "Your Neotec project budget is €300k and you're not hiring a PhD. What's the most the grant can be?", answer: 0, options: [
    { text: "€210k", why: "Correct! 70% × €300k = €210k, under the €250k cap." },
    { text: "€250k", why: "That's the cap. At 70%, €300k gives €210k." },
    { text: "€300k", why: "Neotec covers up to 70%, not all of it. You fund the rest." },
    { text: "€255k", why: "That's the 85% rate, which needs a PhD hire." },
  ] },
  { q: "Autopilot Tech SL had a €432,300 Neotec budget with a PhD, plus €10k of training. What did it get?", answer: 0, options: [
    { text: "€335,000", why: "Correct! 85% × €432,300 = €367k, capped at €325k, plus €10k training = €335k. That's the published figure." },
    { text: "€367,455", why: "That's 85% of the budget before the €325k cap." },
    { text: "€302,610", why: "That's 70%: the PhD rate is 85%." },
    { text: "€250,000", why: "That's the cap without a PhD." },
  ] },
  { q: "You borrow €200k from ENISA. At 1-year Euribor of 3.239% plus 4 points, what's the first-tranche interest a year?", answer: 0, options: [
    { text: "About €14.5k", why: "Correct! 3.239% + 4% = 7.239%. €200k × 7.239% ≈ €14,478. The second tranche depends on profitability." },
    { text: "About €8k", why: "That's the 4 points alone. Add the Euribor." },
    { text: "About €6.5k", why: "That's the Euribor alone." },
    { text: "Nothing until you're profitable", why: "Only the second tranche waits for profits. The first is paid regardless." },
  ] },
]
