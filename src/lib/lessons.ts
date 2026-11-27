// The "Learn" track: short lessons that each answer one founder question on the founder's own numbers, then check it
// against real companies. Every figure a lesson shows points at an entry in LESSON_SOURCES; lessons.test.ts fails if
// one doesn't, or if a source is listed but never used. Every class is free: class 1 opens for anyone, the rest with a free account.

export type LessonSource = { id: string; label: string; url: string }

export const LESSON_SOURCES: LessonSource[] = [
  { id: "crv", label: "CRV, Startup runway: how to calculate it, extend it and time your raise", url: "https://www.crv.com/content/startup-runway" },
  { id: "carta24", label: "Carta (Peter Walker), Founders should plan for much longer between rounds, Feb 2025", url: "https://carta.com/data/linkedin-time-between-rounds-lengthened-2025/" },
  { id: "carta25", label: "Carta (Peter Walker), Time between startup rounds is finally trending down", url: "https://carta.com/data/linkedin-time-between-startup-rounds-improving/" },
  { id: "dealroom", label: "Dealroom stage bands for Europe (July 2026), as listed in Waveup's Seed Round Benchmarks 2026", url: "https://waveup.com/blog/seed-round-benchmarks/" },
  { id: "pitchbook", label: "PitchBook, European VC Valuations Report, Q1 2025", url: "https://files.pitchbook.com/website/files/pdf/Q1_2025_European_VC_Valuations_Report_19303.pdf" },
  { id: "equidamDef", label: "Equidam, Pre-Seed Q1 2026: how pre-seed is defined", url: "https://www.equidam.com/startup-valuation-delta-q1-2026/" },
  { id: "altoira", label: "Altoira, Seed funding rounds best practice guide (target dilution by stage, from Carta and others)", url: "https://www.altoira.com/insights/seed-funding-rounds-best-practice-guide" },
  { id: "disco", label: "Crowdfund Insider, Sep 2024: Disco tops £150,000 on Crowdcube", url: "https://www.crowdfundinsider.com/2024/09/230508-crowdcube-crowdfunding-og-tops-150000-for-music-streaming-firm-disco-on-platform-he-co-founded/" },
  { id: "impossibrew", label: "FoodBev, Feb 2025: Impossibrew secures £1.2M in crowdfunding", url: "https://www.foodbev.com/news/impossibrew-secures-1-2m-in-crowdfunding-to-propel-growth-in-the-non-alcoholic-beverage-market" },
]

export type Module = { n: number; title: string; blurb: string; ready: boolean }
export const MODULES: Module[] = [
  { n: 1, title: "Should you raise, and how much?", blurb: "Your stage, your runway, your round and what it costs you", ready: true },
  { n: 2, title: "How long will the money last once you hire?", blurb: "Month by month, with hires and growth", ready: true },
  { n: 3, title: "What valuation can you ask for?", blurb: "Where the price comes from, priced rounds and SAFEs", ready: true },
  { n: 4, title: "Who will own what after a few rounds?", blurb: "Your cap table, option pools included", ready: true },
  { n: 5, title: "Does each customer make you money?", blurb: "CAC, LTV and payback", ready: true },
  { n: 6, title: "Are you growing fast enough?", blurb: "Growth rates, ARR and the benchmarks", ready: true },
  { n: 7, title: "What will the money buy?", blurb: "Use of funds and milestones", ready: true },
  { n: 8, title: "What if it goes wrong?", blurb: "Best, base and worst case, and the cut that saves you", ready: true },
  { n: 9, title: "Should you take ENISA before equity?", blurb: "Spain's public money: ENISA loans, Neotec grants and your round", ready: true },
]

/** #learn is the class list; #learn-1 … #learn-9 open one class. lessonOf falls back to class 1 for anything else. */
export const hashFor = (n: number) => `#learn-${n}`
export const lessonOf = (h: string) => { const m = /^#learn(?:-([1-9]))?$/.exec(h); return m ? Number(m[1] ?? 1) : 1 }

/** One priced round. Valuations here are pre-money. */
export type Round = { name: string; raise: number; pre: number }

/** The three numbers every round comes down to. */
export function roundMath(pre: number, raise: number, stakeBefore = 1) {
  const post = pre + raise
  const dilution = post > 0 ? raise / post : 0
  return { post, dilution, after: stakeBefore * (1 - dilution) }
}

/** Founders' stake after each round in turn, starting from `start` (1 = 100%). */
export function stakePath(rounds: Round[], start = 1) {
  let s = start
  return rounds.map(r => { const m = roundMath(r.pre, r.raise, s); s = m.after; return { ...r, ...m } })
}


// ---- Lesson 1: Should you raise, and how much? ----

/** What the founder has built so far: the one question that sets the stage. */
export type Built = "idea" | "prototype" | "live" | "paying"
export type StageInfo = { built: Built; label: string; stage: string; want: string; next: string; pre: number; band: [number, number] }
export const STAGE_FOR: StageInfo[] = [
  { built: "idea", label: "Just an idea", stage: "Before pre-seed",
    want: "Most investors wait for a first version. Money at this point usually comes from you, friends and family, grants or an accelerator.",
    next: "Build a first version and put it in front of real users.", pre: 2_400_000, band: [0.05, 0.15] },
  { built: "prototype", label: "A prototype or first version", stage: "Pre-seed",
    want: "A team that can build it, a real problem, and a first version people can try.",
    next: "Launch, and show people use it.", pre: 2_400_000, band: [0.05, 0.15] },
  { built: "live", label: "Live, no revenue yet", stage: "Pre-seed, moving to seed",
    want: "Usage: people come back without being pushed. Without revenue, that's what they'll judge.",
    next: "Get the first paying customers.", pre: 2_400_000, band: [0.05, 0.15] },
  { built: "paying", label: "Live with paying customers", stage: "Seed",
    want: "Revenue, and signs it grows: customers who stay and pay more over time.",
    next: "Growth that repeats: more money in brings more customers. That's the Series A test.", pre: 5_600_000, band: [0.15, 0.25] },
]
export const stageFor = (b: Built) => STAGE_FOR.find(s => s.built === b)!

export type Verdict = "profitable" | "early" | "start" | "late" | "urgent"
/** Net burn, runway and when to start raising. Thresholds follow CRV: open the round with 12 to 18 months left. */
export function runwayCheck(cash: number, spend: number, revenue: number) {
  const net = spend - revenue
  const runway = net > 0 ? cash / net : Infinity
  const verdict: Verdict = net <= 0 ? "profitable" : runway > 18 ? "early" : runway >= 12 ? "start" : runway >= 6 ? "late" : "urgent"
  return { net, runway, verdict }
}
export const VERDICT_TEXT: Record<Verdict, { title: string; body: string; tone: "ok" | "warn" | "bad" }> = {
  profitable: { title: "Revenue covers your spend", body: "You don't need to raise to survive. Raise only if money would make you grow much faster.", tone: "ok" },
  early: { title: "You have time", body: "Build toward your next milestone. Start talking to investors when you're down to about 18 months.", tone: "ok" },
  start: { title: "Start raising now", body: "This is the window: open the round with 12 to 18 months of money left.", tone: "warn" },
  late: { title: "You're late, start this week", body: "Raising takes months. Start now, and plan which costs you'd cut if it runs long.", tone: "bad" },
  urgent: { title: "Urgent", body: "Under six months is a weak position to raise from. Cut spend now and talk to the people who already back you.", tone: "bad" },
}

/** Raise enough that today's cash plus the round covers `months` at the planned spend. Revenue is held flat, on purpose. */
export function raiseNeeded(months: number, plannedSpend: number, revenue: number, cash: number) {
  const net = Math.max(0, plannedSpend - revenue)
  return { net, total: months * net, raise: Math.max(0, months * net - cash) }
}

/** Two real European rounds whose numbers were published (both crowdfunded, so the pitch was public). */
export const REAL_ROUNDS = [
  { name: "Disco", what: "Music discovery app, UK", when: "Sep 2024", stage: "Pre-seed", raise: 157_034, pre: 4_000_000, ccy: "£", src: "disco",
    note: "Raised on Crowdcube after a £140k angel round. No revenue figures published." },
  { name: "Impossibrew", what: "Alcohol-free beer, UK", when: "Feb 2025", stage: "Seed", raise: 1_284_151, pre: 12_000_000, ccy: "£", src: "impossibrew",
    note: "836 investors, more than double its target. Monthly revenue was expected to reach about £700k in January 2025." },
]

export type QuizOption = { text: string; why: string }
export type QuizQ = { q: string; options: QuizOption[]; answer: number }
export const LESSON1_QUIZ: QuizQ[] = [
  { q: "You have €120k in the bank, spend €15k a month and bring in €5k a month. How long does the money last?", answer: 1, options: [
    { text: "8 months", why: "That's €120k ÷ €15k. You forgot the revenue coming in." },
    { text: "12 months", why: "Correct! Net burn = €15k − €5k = €10k a month. Runway = €120k ÷ €10k = 12 months." },
    { text: "24 months", why: "That's €120k ÷ €5k: you divided by revenue instead of net burn." },
    { text: "6 months", why: "Check the burn: €15k − €5k = €10k a month, so €120k lasts 12 months." },
  ] },
  { q: "You have 12 months of money left. When should you start raising?", answer: 0, options: [
    { text: "Now", why: "Correct! The usual advice is to open the round with 12 to 18 months left, because raising takes months." },
    { text: "When you're down to 6 months", why: "By then you're raising under pressure, and investors can tell." },
    { text: "Once the product is perfect", why: "It never is. Raise against a milestone, not perfection." },
    { text: "Only once you're profitable", why: "If you're profitable you may not need to raise at all. At 12 months of runway, you do." },
  ] },
  { q: "After the round you'll spend €25k a month and earn €5k. You want 24 months and have €60k today. How much should you raise?", answer: 0, options: [
    { text: "€420k", why: "Correct! Net burn = €25k − €5k = €20k. 24 × €20k = €480k. Minus the €60k you have = €420k." },
    { text: "€480k", why: "That's the full 24 months. You already have €60k, so you need €60k less." },
    { text: "€600k", why: "That's 24 × €25k: it ignores your revenue and your cash." },
    { text: "€540k", why: "You took off your cash but forgot the €5k a month coming in." },
  ] },
  { q: "You raise €500k at a €2M pre-money valuation. How much of the company do you give away?", answer: 0, options: [
    { text: "20%", why: "Correct! Post-money = €2M + €0.5M = €2.5M. Dilution = €0.5M ÷ €2.5M = 20%." },
    { text: "25%", why: "That's €0.5M ÷ €2M, dividing by the pre-money. Always divide by the post-money." },
    { text: "2.5%", why: "Check the decimals: €0.5M ÷ €2.5M = 0.2, which is 20%." },
    { text: "80%", why: "80% is what you keep, not what you give away." },
  ] },
  { q: "Your product is live and customers pay for it. Which round are you most likely raising?", answer: 1, options: [
    { text: "Pre-seed", why: "Pre-seed is for a team and a first version. You're past that." },
    { text: "Seed", why: "Correct! A live product with paying customers is what seed investors look for." },
    { text: "Series A", why: "Series A wants growth that repeats, not just first revenue." },
    { text: "Series B", why: "Series B is for scaling something already proven." },
  ] },
  { q: "Disco raised £157k at a £4M pre-money in 2024. Roughly how much did it give away?", answer: 0, options: [
    { text: "About 4%", why: "Correct! £157k ÷ (£4M + £157k) = 3.8%. A small round at a decent price costs little." },
    { text: "About 16%", why: "Check the maths: £157k ÷ £4.157M is under 4%." },
    { text: "About 40%", why: "That would need a valuation around £240k." },
    { text: "About 25%", why: "£157k ÷ £4.157M = 3.8%, far below 25%." },
  ] },
]

// ---- Shared maths for lessons 2–8. Pure functions, tested in lessons.test.ts. ----

/** Spain, employer social security on a standard permanent contract, 2026: common contingencies 23.60%, unemployment
 *  5.50%, FOGASA 0.20%, training 0.60%, MEI 0.75%. Accident insurance comes on top and depends on the job. */
export const SPAIN_EMPLOYER_SS = 0.236 + 0.055 + 0.002 + 0.006 + 0.0075

export type Hire = { count: number; salary: number; start: number }  // gross monthly salary per person; start = month index (0 = now)
export type CashMonth = { m: number; cash: number; spend: number; revenue: number }

/** Month-by-month cash: revenue grows by `growth` each month, hires add salary × (1 + employer tax) from their start month. */
export function cashPath(o: { cash: number; spend: number; revenue: number; growth: number; hires?: Hire[]; tax?: number; spendCut?: number; horizon?: number }) {
  const tax = o.tax ?? SPAIN_EMPLOYER_SS, horizon = o.horizon ?? 48
  const months: CashMonth[] = []
  let cash = o.cash, rev = o.revenue, zero: number | null = null, breakeven: number | null = null
  for (let m = 0; m < horizon; m++) {
    const hiring = (o.hires ?? []).reduce((s, h) => s + (m >= h.start ? h.count * h.salary * (1 + tax) : 0), 0)
    const spend = o.spend * (1 - (o.spendCut ?? 0)) + hiring
    if (breakeven === null && rev >= spend) breakeven = m
    cash = cash - spend + rev
    months.push({ m, cash, spend, revenue: rev })
    if (zero === null && cash < 0) zero = m
    rev = rev * (1 + o.growth)
  }
  // Default alive (Paul Graham): revenue catches spend before the money runs out.
  const alive = breakeven !== null && (zero === null || breakeven <= zero)
  return { months, zero, breakeven, alive }
}

/** Post-money SAFE (Y Combinator, 2018 on): ownership = investment ÷ post-money valuation cap. */
export const safeOwnership = (investment: number, postCap: number) => (postCap > 0 ? investment / postCap : 0)

/** A cap table across priced rounds with an option pool that is topped up before each round (the "option pool shuffle"):
 *  new investors buy raise ÷ post-money; the pool is then brought up to `pool` of the post-money, taken from everyone
 *  who held shares before the round. Holdings are fractions that always sum to 1. */
export type CapRound = { name: string; raise: number; pre: number; pool: number }
export function capTable(rounds: CapRound[]) {
  let h: Record<string, number> = { Founders: 1 }
  const rows: { name: string; post: number; holdings: Record<string, number> }[] = [{ name: "Start", post: 0, holdings: { ...h } }]
  for (const r of rounds) {
    const post = r.pre + r.raise
    const inv = post > 0 ? r.raise / post : 0
    const poolNow = (h["Option pool"] ?? 0) * (1 - inv)
    const topUp = Math.max(0, r.pool - poolNow)
    const others = Object.keys(h).filter(k => k !== "Option pool")
    const othersTotal = others.reduce((s, k) => s + h[k], 0)
    const scale = othersTotal > 0 ? (1 - inv - poolNow - topUp) / othersTotal : 0
    const next: Record<string, number> = {}
    for (const k of others) next[k] = h[k] * scale
    next["Option pool"] = poolNow + topUp
    next[`${r.name} investors`] = inv
    h = next
    rows.push({ name: r.name, post, holdings: { ...h } })
  }
  return rows
}

/** Unit economics, as David Skok defines them: LTV = monthly revenue per customer × gross margin ÷ monthly churn;
 *  months to recover CAC = CAC ÷ (monthly revenue per customer × gross margin). */
export function unitEconomics(o: { price: number; margin: number; churn: number; marketing: number; newCustomers: number }) {
  const cac = o.newCustomers > 0 ? o.marketing / o.newCustomers : Infinity
  const monthlyProfit = o.price * o.margin
  const lifetime = o.churn > 0 ? 1 / o.churn : Infinity
  const ltv = o.churn > 0 ? monthlyProfit / o.churn : Infinity
  return { cac, monthlyProfit, lifetime, ltv, ratio: cac > 0 ? ltv / cac : Infinity, payback: monthlyProfit > 0 ? cac / monthlyProfit : Infinity }
}

/** Growth from two readings `months` apart: compound monthly rate, its weekly and yearly equivalents, ARR, and the
 *  months it takes to reach a target ARR at that rate. */
export function growthMetrics(o: { mrrNow: number; mrrThen: number; months: number; targetArr: number }) {
  const monthly = o.mrrThen > 0 && o.months > 0 ? Math.pow(o.mrrNow / o.mrrThen, 1 / o.months) - 1 : 0
  const weekly = Math.pow(1 + monthly, 12 / 52) - 1
  const yearly = Math.pow(1 + monthly, 12)
  const arr = o.mrrNow * 12
  const toTarget = arr >= o.targetArr ? 0 : monthly > 0 && arr > 0 ? Math.log(o.targetArr / arr) / Math.log(1 + monthly) : Infinity
  return { monthly, weekly, yearly, arr, toTarget }
}

/** What a round pays for: monthly cost of each line, how many months the raise plus cash covers, and the months left
 *  over once the milestone is reached. */
export type FundLine = { name: string; monthly: number }
export function fundsPlan(o: { raise: number; cash: number; revenue: number; lines: FundLine[]; milestone: number }) {
  const spend = o.lines.reduce((s, l) => s + Math.max(0, l.monthly), 0)
  const net = Math.max(0, spend - o.revenue)
  const covers = net > 0 ? (o.raise + o.cash) / net : Infinity
  return { spend, net, covers, left: covers - o.milestone, split: o.lines.map(l => ({ ...l, share: spend > 0 ? Math.max(0, l.monthly) / spend : 0 })) }
}
