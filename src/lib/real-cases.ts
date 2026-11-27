// Real companies, real filings. Every model input is one of three things, and the chip next to it says which:
//   Source  — quoted as-is from a filing, a pitch page or the founder's own post (note says where)
//   Derived — my arithmetic on quoted figures (note gives the formula)
//   Est.    — never disclosed; an explicit assumption (note says why that value)
// Anything a case doesn't give is filled by one written-down policy (fill() below), never picked to make a case look tidy.
// Raw figures and URLs for every case: reports/Real startup cases with raw numbers.md
import type { Inputs } from "./model"
import type { Stage } from "./benchmarks"
import type { Region } from "./format"

export type Cite = { label: string; url: string }
export type Group = "night" | "consumer" | "health" | "fintech" | "saas" | "hardware"
export const GROUPS: { id: Group; label: string }[] = [
  { id: "night", label: "Nightlife, drinks and sobriety" },
  { id: "consumer", label: "Consumer apps and marketplaces" },
  { id: "health", label: "Health and wellness" },
  { id: "fintech", label: "Fintech" },
  { id: "saas", label: "SaaS and AI" },
  { id: "hardware", label: "Hardware" },
]
type K = keyof Inputs
type Notes = Partial<Record<K, string>>
export type RealCase = {
  id: string
  inputs: Inputs
  industry: string; stage: Stage; region: Region; ccy: string
  asOf: string
  src: Notes; derived: Notes; est: Notes
  crowd?: boolean
  group: Group
  score: number          // how many of the 8 core inputs come from a source or arithmetic on one
  cites: Cite[]
}

const CORE: K[] = ["raise", "pre", "cash", "mrr", "growth", "margin", "costs", "target"]
const MARGIN: Record<string, number> = { consumer: 70, healthtech: 70, fintech: 60, saas: 80, ai: 75, hardware: 40, ecommerce: 45 }

type Spec = {
  id: string; name: string; blurb: string
  industry: string; stage: Stage; region: Region; ccy: string; asOf: string
  crowd?: boolean; night?: boolean
  v: Partial<Inputs>                // every value given here must have a note in src, derived or est
  src?: Notes; derived?: Notes; est?: Notes
  cites: Cite[]
}

/** Fill whatever a case doesn't disclose, by one fixed policy, and record why. */
function fill(s: Spec): RealCase {
  const src = { ...(s.src ?? {}) }, derived = { ...(s.derived ?? {}) }, est = { ...(s.est ?? {}) }
  const v: Partial<Inputs> = { ...s.v }
  const has = (k: K) => v[k] !== undefined
  const put = (k: K, val: number, why: string) => { if (!has(k)) { (v as any)[k] = val; est[k] = why } }
  const raise = v.raise ?? 0
  if (raise > 0) put("pre", s.crowd ? 5000000 : Math.round(raise * 4 / 1000) * 1000,
    s.crowd ? "not found; $5M sits in the middle of the crowdfunding valuations in this dataset" : "not disclosed; assumes about 20% sold, near the seed median (Carta)")
  else put("pre", 1000000, "no round, so no valuation; placeholder")
  put("costs", raise > 0 ? Math.round(raise / 18 / 100) * 100 : 3000, raise > 0 ? "not disclosed; assumes the round was sized for about 18 months of spend" : "not disclosed; tools and hosting for a small team")
  put("cash", 0, "not disclosed; modelled as nothing but the round")
  put("margin", MARGIN[s.industry] ?? 70, `not disclosed; typical for ${s.industry === "ecommerce" ? "D2C brands" : s.industry === "hardware" ? "hardware" : s.industry}`)
  if (!has("mrr")) {
    v.mrr = 0; est.mrr = "not disclosed; modelled as pre-revenue"
    put("revStart", 6, "not disclosed; assumes revenue starts 6 months in")
    put("revStartMrr", Math.max(500, Math.round((v.costs ?? 0) * 0.05 / 100) * 100), "not disclosed; assumes the first paid month brings in about 5% of monthly costs")
  } else if ((v.mrr ?? 0) === 0) {
    put("revStart", 6, "not disclosed; assumes revenue starts 6 months in")
    put("revStartMrr", Math.max(500, Math.round((v.costs ?? 0) * 0.05 / 100) * 100), "not disclosed; assumes the first paid month brings in about 5% of monthly costs")
  }
  put("growth", 15, "not disclosed; 15% a month is a strong early pace")
  put("costGrowth", 2, "no plan published")
  const breakEven = (v.costs ?? 0) / Math.max(0.05, (v.margin ?? 70) / 100)
  put("target", Math.max(5000, Math.round(breakEven * 0.5 / 1000) * 1000), "no milestone published; assumes the next round wants revenue covering about half of costs")
  put("window", 6, "standard assumption: six months to close a round")
  put("pool", 10, "standard assumption: 10% option pool")
  put("buffer", 20, "standard assumption: 20% safety buffer")
  if (!has("revStart")) v.revStart = 0
  if (!has("revStartMrr")) v.revStartMrr = 0
  const inputs: Inputs = { name: s.name, blurb: s.blurb, inst: "none", iamt: 0, idisc: 20, icap: 0, s1: 50, s2: 35, items: [], usePlan: false, ...(v as any) }
  const score = CORE.filter(k => src[k] || derived[k]).length
  const group: Group = s.night ? "night" : s.industry === "healthtech" ? "health" : s.industry === "fintech" ? "fintech" : s.industry === "saas" || s.industry === "ai" ? "saas" : s.industry === "hardware" ? "hardware" : "consumer"
  return { id: s.id, inputs, industry: s.industry, stage: s.stage, region: s.region, ccy: s.ccy, asOf: s.asOf, src, derived, est, crowd: s.crowd, group, score, cites: s.cites }
}

const EDGAR = (cik: string, acc: string, doc = "primary_doc.xml") => `https://www.sec.gov/Archives/edgar/data/${cik}/${acc}/${doc}`

const SPECS: Spec[] = [
  // ───────────── US Reg CF: full P&L from SEC filings ─────────────
  { id: "barglance", name: "BarGlance", night: true, industry: "consumer", stage: "preseed", region: "us", ccy: "USD", asOf: "2022-12-31", crowd: true,
    blurb: "Nightlife app from Charleston, SC. Its 2023 Wefunder round put the whole P&L on SEC EDGAR: $35,044 revenue, a $77,559 loss and $9,310 in the bank. Modelled at the $63,200 actually raised on Wefunder; the founders described a wider $2M round at an $8M cap that isn't in the filing. The closest public comparable to a night-out app.",
    v: { raise: 63200, pre: 7936800, cash: 9310, mrr: 2920, growth: 4.0, margin: 50, costs: 7923, costGrowth: 2, target: 25000 },
    src: { raise: "Kingscrowd: $63,200 raised", cash: "Form C, FY2022" },
    derived: { pre: "$8M cap (post assumed) − raise", mrr: "FY2022 revenue $35,044 ÷ 12", growth: "FY2021→22 revenue +61%, as a monthly rate", costs: "(FY2022 loss + gross profit at 50%) ÷ 12, so net burn matches the filing" },
    est: { margin: "the filing books almost all costs as COGS; ad-funded apps run about 50%", target: "no milestone published" },
    cites: [{ label: "Form C, SEC EDGAR (Apr 2023)", url: EDGAR("1972801", "000167025423000325") }, { label: "Kingscrowd summary", url: "https://kingscrowd.com/barglance-on-wefunder-2023/" }, { label: "Wefunder page", url: "https://wefunder.com/barglance" }] },

  { id: "fourplay", name: "Fourplay Social", industry: "consumer", stage: "preseed", region: "us", ccy: "USD", asOf: "2023-12-31", crowd: true,
    blurb: "Double-dating app, New York. Four years of filed accounts: losses grew from $84k (2021) to $292k (2023) and $490k (2024) while revenue stayed under $6k a year. 45,000 downloads. Modelled at end-2023, just before its $56,980 Wefunder round at an $8M cap; most of its cash came from private SAFEs filed on Form D.",
    v: { raise: 56980, pre: 7943020, cash: 97992, mrr: 446, margin: 63.9, costs: 24627 },
    src: { raise: "Reg CF close, Apr 2024", cash: "Form C-AR, FY2023" },
    derived: { pre: "$8M cap (post assumed) − raise", mrr: "FY2023 revenue $5,352 ÷ 12", margin: "FY2023 (revenue − COGS) ÷ revenue", costs: "(FY2023 loss + gross profit) ÷ 12" },
    est: { growth: "revenue fell the next year; 15% is a planning assumption, not history" },
    cites: [{ label: "Form C-AR FY2024, SEC EDGAR", url: EDGAR("1934354", "000193435426000005") }, { label: "Form C (Jan 2024), SEC EDGAR", url: EDGAR("1934354", "000167025424000060") }, { label: "Kingscrowd summary", url: "https://kingscrowd.com/fourplay-social-on-wefunder-2024/" }] },

  { id: "orokii", name: "Orokii", industry: "fintech", stage: "preseed", region: "us", ccy: "USD", asOf: "2023-12-31", crowd: true,
    blurb: "Remittance app, New Jersey, six staff, seven money-transmitter licences. Raised about $56,000 on Wefunder at a $6M valuation. Revenue was $6,989 in 2023 and fell to $462 in 2024 while it kept losing $118k–$169k a year.",
    v: { raise: 56000, pre: 5944000, cash: 8408, mrr: 582, costs: 14474 },
    src: { raise: "Kingscrowd ($52,500 on the Wefunder page)", cash: "Form C-AR, FY2023" },
    derived: { pre: "$6M valuation (post assumed) − raise", mrr: "FY2023 revenue $6,989 ÷ 12", costs: "(FY2023 loss $169,490 + gross profit at 60%) ÷ 12" },
    cites: [{ label: "Form C-AR FY2024, SEC EDGAR", url: EDGAR("1991264", "000167025425000426") }, { label: "Form C (Sep 2023), SEC EDGAR", url: EDGAR("1991264", "000167025423000879") }, { label: "Kingscrowd summary", url: "https://kingscrowd.com/orokii-on-wefunder-2023/" }] },

  { id: "qwesty", name: "Qwesty", industry: "consumer", stage: "preseed", region: "us", ccy: "USD", asOf: "2023-12-31", crowd: true,
    blurb: "AI real-estate marketplace, Florida, no employees, $9 in the bank. Priced its Wefunder round at a stated $10.5M pre-money and raised $78,081 from 47 investors, with no revenue yet.",
    v: { raise: 78081, pre: 10533170, cash: 9, mrr: 0, costs: 4163 },
    src: { raise: "Kingscrowd: $78,081 raised", pre: "Form C: pre-money $10,533,170", cash: "FY2023 (Kingscrowd from the amended filing)", mrr: "Form C: revenue $0" },
    derived: { costs: "FY2023 loss $49,958 ÷ 12" },
    cites: [{ label: "Form C, SEC EDGAR (Feb 2024)", url: EDGAR("2007530", "000167025424000146") }, { label: "Kingscrowd summary", url: "https://kingscrowd.com/qwesty-on-wefunder-2024/" }] },

  { id: "flavor", name: "Flavor App", industry: "consumer", stage: "preseed", region: "us", ccy: "USD", asOf: "2023-12-31", crowd: true,
    blurb: "Restaurant-discovery video app, one employee. Asked for $150,000 on Wefunder at a $20M SAFE cap, pre-revenue, after a six-week pilot it says grew 53% week on week. The amount actually raised isn't public, so the goal is used.",
    v: { raise: 150000, pre: 19850000, cash: 79978, mrr: 0, costs: 1643 },
    src: { raise: "Wefunder campaign goal (not the amount raised)", cash: "Form C, FY2023", mrr: "Form C: revenue $0" },
    derived: { pre: "$20M cap (post assumed) − raise", costs: "FY2023 loss $19,712 ÷ 12" },
    cites: [{ label: "Form C, SEC EDGAR (Aug 2024)", url: EDGAR("2027678", "000167025424000838") }, { label: "Wefunder page", url: "https://wefunder.com/flavor.app" }] },

  { id: "fanaty", name: "Fanaty", industry: "consumer", stage: "preseed", region: "us", ccy: "USD", asOf: "2025-12-31", crowd: true,
    blurb: "Sports fan app, one employee. Revenue grew 53% to $128,519 in 2025 at a 61% gross margin, but it lost $243,931 and had $8,966 left when it filed its Wefunder round in Aug 2026. Valuation cap not public.",
    v: { raise: 50000, cash: 8966, mrr: 10710, growth: 3.6, margin: 60.6, costs: 26813 },
    src: { raise: "Form C target (minimum); round open to Apr 2027", cash: "Form C, FY2025" },
    derived: { mrr: "FY2025 revenue $128,519 ÷ 12", growth: "FY2024→25 revenue +53%, as a monthly rate", margin: "FY2025 (revenue − COGS) ÷ revenue", costs: "(FY2025 loss + gross profit) ÷ 12" },
    cites: [{ label: "Form C, SEC EDGAR (Aug 2026)", url: EDGAR("2143278", "000214327826000001") }] },

  { id: "whiteflag", name: "WhiteFlag", industry: "healthtech", stage: "preseed", region: "us", ccy: "USD", asOf: "2022-12-31", crowd: true,
    blurb: "Peer-support mental-health app, Denver, ten staff, no revenue. Burned about $84k a month and closed a $108,306 StartEngine round in Dec 2023. Long-term debt reached $2.75M by 2024, so it probably raised over $3M in notes outside the crowd.",
    v: { raise: 108306, cash: 53149, mrr: 0, costs: 83689 },
    src: { raise: "Form C-U: closed $108,306", cash: "Form C, FY2022", mrr: "Form C: revenue $0" },
    derived: { costs: "FY2022 loss $1,004,272 ÷ 12" },
    cites: [{ label: "Form C-U, SEC EDGAR (Dec 2023)", url: EDGAR("1990703", "000166516023002009") }, { label: "Form C-AR FY2024, SEC EDGAR", url: EDGAR("1990703", "000166516025001002") }] },

  { id: "goodthoughts", name: "Good Thoughts", industry: "healthtech", stage: "preseed", region: "us", ccy: "USD", asOf: "2024-12-31", crowd: true,
    blurb: "Virtual-world therapy platform for therapists, three staff, pre-revenue. Closed $161,126 on StartEngine in 2025 at a $9.4M pre-money after $741k of earlier capital; cash had fallen to $19,566.",
    v: { raise: 161126, pre: 9402132, cash: 19566, mrr: 0, costs: 18432 },
    src: { raise: "Form C-U: closed $161,125.93", pre: "Kingscrowd: pre-money $9,402,132", cash: "Form C-U, FY2024", mrr: "Form C-U: revenue $0" },
    derived: { costs: "FY2024 loss $221,185 ÷ 12" },
    cites: [{ label: "Form C-U, SEC EDGAR (Aug 2025)", url: EDGAR("2052774", "000166516025001374") }, { label: "Kingscrowd summary", url: "https://kingscrowd.com/good-thoughts-on-startengine-2025/" }] },

  { id: "nightwise", name: "NightWise", night: true, industry: "consumer", stage: "seed", region: "us", ccy: "USD", asOf: "2023-12-31", crowd: true,
    blurb: "Georgia company that surfaced in a nightlife-app search; what it actually does couldn't be verified, so treat it as a P&L shape, not a comparable. Revenue tripled to $94,047 in 2023 at a 45% margin while losing $641k, with $3.2M of debt. Priced its 2024 Wefunder round at $10M pre-money.",
    v: { raise: 50000, pre: 10000000, cash: 7864, mrr: 7837, growth: 10.2, margin: 45.1, costs: 56965 },
    src: { raise: "Form C target (minimum)", pre: "Form C: pre-money $10,000,000", cash: "Form C, FY2023" },
    derived: { mrr: "FY2023 revenue $94,047 ÷ 12", growth: "FY2022→23 revenue +221%, as a monthly rate", margin: "FY2023 (revenue − COGS) ÷ revenue", costs: "(FY2023 loss + gross profit) ÷ 12" },
    cites: [{ label: "Form C, SEC EDGAR (Dec 2024)", url: EDGAR("1945171", "000167025424001194") }] },

  { id: "vitia", name: "VITia", industry: "healthtech", stage: "preseed", region: "us", ccy: "USD", asOf: "2024-02-21", crowd: true,
    blurb: "Chronic-disease app using AI and rewards. Raised just $17,000 on Wefunder at a $4M valuation, pre-revenue. The filing reports a $0 loss, which isn't plausible, so costs are an estimate.",
    v: { raise: 17000, pre: 3983000, cash: 24186, mrr: 0, costs: 5000 },
    src: { raise: "Kingscrowd: $17,000 raised", cash: "Form C via Kingscrowd", mrr: "revenue $0" },
    derived: { pre: "$4M valuation (post assumed) − raise" },
    est: { costs: "filing reports a $0 loss, which isn't plausible; placeholder" },
    cites: [{ label: "Kingscrowd summary", url: "https://kingscrowd.com/vitia-on-wefunder-2024/" }] },

  { id: "bardelia", name: "Bardelia", night: true, industry: "ecommerce", stage: "preseed", region: "us", ccy: "USD", asOf: "2023-12-28", crowd: true,
    blurb: "Alcohol-free wine, beer and spirits brand, founded July 2023. Raised $62,000 from two investors on Republic at a $5M valuation before selling anything.",
    v: { raise: 62000, pre: 4938000, cash: 20865, mrr: 0, costs: 8000 },
    src: { raise: "Kingscrowd: $62,000 raised", cash: "Kingscrowd, Dec 2023", mrr: "revenue $0" },
    derived: { pre: "$5M valuation (post assumed) − raise" },
    est: { costs: "pre-launch; the filing's $2,152 loss covers only its first months" },
    cites: [{ label: "Kingscrowd summary", url: "https://kingscrowd.com/bardelia-on-republic-2023/" }] },

  { id: "kingpool", name: "KingPool", industry: "consumer", stage: "preseed", region: "us", ccy: "USD", asOf: "2023-12-31", crowd: true,
    blurb: "Sports-pool social app. Raised $17,350 on Wefunder with $50 in the bank and a $650 annual loss: the smallest real round in this set.",
    v: { raise: 17350, cash: 50, mrr: 0, costs: 54 },
    src: { raise: "Kingscrowd: $17,350 raised", cash: "Kingscrowd, FY2023", mrr: "revenue $0" },
    derived: { costs: "FY2023 loss $650 ÷ 12" },
    cites: [{ label: "Kingscrowd summary", url: "https://kingscrowd.com/kingpool-on-wefunder-2023/" }] },

  { id: "sentivity", name: "Sentivity.ai", industry: "ai", stage: "preseed", region: "us", ccy: "USD", asOf: "2025-04-29", crowd: true,
    blurb: "AI social-media analytics, pre-revenue, one employee, $1,000 in the bank. Its Form C is fully readable: a $6.5M SAFE cap that steps up to $9M at $10k MRR, an itemised $500k use of proceeds and a quarterly MRR ladder the founders committed to. The ladder is a projection and is tagged as one.",
    v: { raise: 500000, pre: 6000000, cash: 1000, mrr: 0, revStart: 2, revStartMrr: 5000, growth: 23, costs: 41667, target: 10000 },
    src: { raise: "Form C, maximum offering", cash: "Form C, Apr 2025", mrr: "Form C: no revenue to date", target: "SAFE cap step-up trigger" },
    derived: { pre: "$6.5M cap (post assumed) − raise", revStart: "Q2 2025 target, about 2 months from filing", revStartMrr: "founders' Q2 2025 MRR projection", growth: "founders' ladder $5k→$210k over 18 months, as a monthly rate", costs: "$500k use of proceeds ÷ 12" },
    est: { margin: "typical for AI SaaS with API costs" },
    cites: [{ label: "Form C PDF, SEC EDGAR", url: EDGAR("2064697", "000182912625003016", "form_c.pdf") }, { label: "Form C XML, SEC EDGAR", url: EDGAR("2064697", "000182912625003016") }] },

  // ───────────── UK crowdfunding: pitch pages + Companies House ─────────────
  { id: "shoorah", name: "Shoorah", industry: "healthtech", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2023-07-21", crowd: true,
    blurb: "UK mental-wellbeing app. Raised £163,249 on Seedrs/Republic Europe at a £3.6M pre-money, SEIS/EIS, six weeks after launch with 12,000 downloads. No revenue, cash or burn figure in the pitch; filed accounts a year later show £18k cash and net liabilities, which is where the cost estimate comes from.",
    v: { raise: 163249, pre: 3600000, cash: 20000, mrr: 1500, margin: 70, costs: 12000, target: 30000 },
    src: { raise: "Republic Europe pitch", pre: "Republic Europe pitch" },
    est: { cash: "not in the pitch; founders had put in 'a six-figure amount'", mrr: "not disclosed; 12k downloads at £9.99/mo with a low paid share", margin: "App Store fee plus hosting", costs: "£10–15k/mo inferred from the fall in filed cash", target: "no milestone published" },
    cites: [{ label: "Republic Europe pitch page", url: "https://europe.republic.com/shoorah" }, { label: "Companies House filing history", url: "https://find-and-update.company-information.service.gov.uk/company/14174217/filing-history" }, { label: "Filed accounts (Endole mirror)", url: "https://open.endole.co.uk/insight/company/14174217-shoorah-ltd" }] },

  { id: "xigxag", name: "xigxag", industry: "consumer", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2021-12-10", crowd: true,
    blurb: "Listen-and-read audiobook app. Raised £559,630 on Seedrs at a £5M pre-money, 224% of target, with about 11,000 downloads and a 6.5% purchase conversion. Carried a Bounce Back Loan and director loans; filed accounts in 2024 show £66k cash and net liabilities.",
    v: { raise: 559630, pre: 5017905 },
    src: { raise: "Republic Europe pitch", pre: "Republic Europe pitch" },
    cites: [{ label: "Republic Europe pitch page", url: "https://europe.republic.com/xigxag" }, { label: "Filed accounts (Endole mirror)", url: "https://open.endole.co.uk/insight/company/12102414-xigxag-limited" }] },

  { id: "stasher", name: "Stasher", industry: "consumer", stage: "seed", region: "uk", ccy: "GBP", asOf: "2023-10-11", crowd: true,
    blurb: "Luggage-storage marketplace, 600+ cities. Raised £566,442 at a £15M pre-money after turning over £1.4M in 2022 and £265k in its best month (June 2023, peak season), 'almost at breakeven' in Q2. Over £3.5M raised in total, so above this dataset's usual size. Revenue is gross bookings; the take rate isn't public.",
    v: { raise: 566442, pre: 15002171, mrr: 265000, growth: 7.7, margin: 50, costs: 135000 },
    src: { raise: "Republic Europe pitch", pre: "Republic Europe pitch", mrr: "angel memo: £265k in June 2023, peak month" },
    derived: { growth: "H1 2023 +143% year on year, as a monthly rate", costs: "'Q2 closed almost at breakeven' ⇒ costs ≈ gross profit at the June peak" },
    est: { margin: "hosts keep part of each booking; Stasher's share not disclosed" },
    cites: [{ label: "Republic Europe pitch page", url: "https://europe.republic.com/stasher" }, { label: "AJO Syndicate deal memo", url: "https://ajosyndicate.substack.com/p/stasher-deal-update" }] },

  { id: "placed", name: "Placed App", industry: "consumer", stage: "seed", region: "uk", ccy: "GBP", asOf: "2021-05-05", crowd: true,
    blurb: "Hospitality jobs app. Six Seedrs rounds with every price public: £1.0M pre-money (2016), £2.0M, £2.5M, £4.0M, £6.0M (May 2021, modelled here) and £13.5M (Dec 2022). A rare view of one company's valuation step by step. No revenue or burn disclosed.",
    v: { raise: 916067, pre: 6000917 },
    src: { raise: "Republic Europe pitch: May 2021 round", pre: "Republic Europe pitch: May 2021 round" },
    cites: [{ label: "Republic Europe pitch page (all six rounds)", url: "https://europe.republic.com/placed-app3" }] },

  { id: "kaldi", name: "Kaldi", industry: "fintech", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2024-02-15", crowd: true,
    blurb: "Round-up savings app with Mastercard support. Targeted £635,000 on Crowdcube at an £8.2M pre-money, EIS, to finish the app build; £1.71M raised in total by then. The final close wasn't found, so the target is used.",
    v: { raise: 635000, pre: 8167325, mrr: 0 },
    src: { raise: "Crowdcube target (via Crowdfund Insider)", pre: "Crowdcube pitch (via Crowdfund Insider)" },
    derived: { mrr: "pre-launch: the money was to 'finish app build'" },
    cites: [{ label: "Crowdfund Insider, Feb 2024", url: "https://www.crowdfundinsider.com/2024/02/221054-fintech-savings-app-kaldi-secures-472875-via-crowdcube/" }, { label: "Companies House register", url: "https://find-and-update.company-information.service.gov.uk/company/13757407" }] },

  { id: "vitracash", name: "VitraCash", industry: "fintech", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2022-04-15", crowd: true,
    blurb: "Smart-card fintech, 13 staff. Targeted £300,000 on Crowdcube at a £12.5M pre-money with a 15k waitlist and a 100-user beta that moved £200k in four weeks. Final close not found.",
    v: { raise: 300000, pre: 12500000 },
    src: { raise: "Crowdcube target (via Crowdfund Insider)", pre: "Crowdcube pitch (via Crowdfund Insider)" },
    cites: [{ label: "Crowdfund Insider, Apr 2022", url: "https://www.crowdfundinsider.com/2022/04/189923-uk-fintech-vitracash-secures-242984-from-335-investors-via-crowdcube/" }] },

  { id: "scribestar", name: "ScribeStar", industry: "saas", stage: "seed", region: "uk", ccy: "GBP", asOf: "2022-03-15", crowd: true,
    blurb: "Securities-issuance software used by 10 UK law firms. Raised £587,395 on Crowdcube at a £6.7M pre-money, on top of £423,737 raised before the campaign.",
    v: { raise: 587395, pre: 6702236 },
    src: { raise: "Crowdcube, mid-campaign (via Crowdfund Insider)", pre: "Crowdcube pitch (via Crowdfund Insider)" },
    cites: [{ label: "Crowdfund Insider, Mar 2022", url: "https://www.crowdfundinsider.com/2022/03/188259-saas-platform-scribestar-which-streamlines-securities-issuance-process-secures-587k-via-crowdcube/" }] },

  { id: "disco", name: "Disco", industry: "consumer", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2024-09-11", crowd: true,
    blurb: "Music discovery app. Raised £157,034 on Crowdcube at a £4M pre-money, 157% of target, after a £140k angel pre-seed.",
    v: { raise: 157034, pre: 4000000 },
    src: { raise: "Crowdcube close (via Crowdfund Insider)", pre: "Crowdcube pitch (via Crowdfund Insider)" },
    cites: [{ label: "Crowdfund Insider, Sep 2024", url: "https://www.crowdfundinsider.com/2024/09/230508-crowdcube-crowdfunding-og-tops-150000-for-music-streaming-firm-disco-on-platform-he-co-founded/" }] },

  { id: "impossibrew", name: "Impossibrew", night: true, industry: "ecommerce", stage: "seed", region: "uk", ccy: "GBP", asOf: "2025-02-04", crowd: true,
    blurb: "Functional alcohol-free beer. Raised £1.28M from 836 Crowdcube investors at a £12M pre-money, more than double its target, with monthly revenue of £340k a year earlier and about £700k expected for Jan 2025. A drinks brand, not an app, but it shows what the alcohol-free market pays for.",
    v: { raise: 1284151, pre: 12000000, mrr: 700000, growth: 6.2, margin: 40, costs: 300000 },
    src: { raise: "Crowdcube close (via FoodBev)", pre: "Crowdcube pitch (via FoodBev)", mrr: "about £700k, Jan 2025 (stated as expected)" },
    derived: { growth: "£340k (Jan 2024) → £700k (Jan 2025), as a monthly rate" },
    est: { margin: "typical for a drinks brand", costs: "not disclosed; set just above gross profit, as D2C brands at this scale run near break-even" },
    cites: [{ label: "FoodBev, Feb 2025", url: "https://www.foodbev.com/news/impossibrew-secures-1-2m-in-crowdfunding-to-propel-growth-in-the-non-alcoholic-beverage-market" }] },

  { id: "cashcoach", name: "Cash Coach", industry: "fintech", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2020-05-14", crowd: true,
    blurb: "Gamified personal-finance app. Sought £200,000 on Crowdcube for up to 9.16% at a pre-money just under £2M.",
    v: { raise: 200000, pre: 1983333 },
    src: { raise: "Crowdcube target (via Good Money Guide)", pre: "Crowdcube pitch (via Good Money Guide)" },
    cites: [{ label: "Good Money Guide, May 2020", url: "https://goodmoneyguide.com/?p=63450" }] },

  { id: "nuw", name: "Nuw", industry: "consumer", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2019-09-01", crowd: true,
    blurb: "Clothes-swap subscription app. Raised on Seedrs at a £1.5M valuation (up from £1M) with £4.6k of revenue from 157 paying members in its closed beta. The use of funds was published: 66% salaries, 24% marketing, 8% overheads, 2% subscriptions. The amount raised isn't on the page.",
    v: { raise: 150000, pre: 1500525, mrr: 4600 },
    src: { pre: "Seedrs pitch: round valuation", mrr: "Seedrs pitch: £4.6k in Aug 2019" },
    est: { raise: "not shown on the page; assumes about 10% sold" },
    cites: [{ label: "Republic Europe pitch page", url: "https://europe.republic.com/nuw" }] },

  { id: "wunder", name: "Wunder", industry: "consumer", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2022-06-02", crowd: true,
    blurb: "Social giving platform. Opened a £1M Seedrs round at a £25M pre-launch valuation, with no product live: a useful upper bound on what a story alone was priced at in 2022.",
    v: { raise: 1000000, pre: 25000000, mrr: 0 },
    src: { raise: "Seedrs target (press)", pre: "'pre-launch valuation £25M' (press)" },
    derived: { mrr: "pre-launch" },
    cites: [{ label: "Business in the News, Jun 2022", url: "https://businessinthenews.co.uk/2022/06/02/first-fully-verified-uk-social-platform-for-collective-giving-secures-highest-ever-pre-launch-valuation-of-25-million-on-seedrs/?amp=1" }] },

  { id: "wya", name: "Where You At", night: true, industry: "consumer", stage: "preseed", region: "uk", ccy: "GBP", asOf: "2024-03-01",
    blurb: "London nightlife safety app with 50,000+ downloads and partners like Drumsheds and XOYO. Raised a £2.5M pre-seed led by Star Capital with Cambridge Enterprise. Only the amount is public, so almost everything else here is an estimate.",
    v: { raise: 2500000 },
    src: { raise: "Startups Magazine" },
    cites: [{ label: "Startups Magazine, Oct 2024", url: "https://startupsmagazine.co.uk/article-where-you-raises-ps25m-enhance-nightlife-safety" }] },

  // ───────────── Open startups: founders' own numbers ─────────────
  { id: "buffer", name: "Buffer (2011 seed)", industry: "saas", stage: "seed", region: "us", ccy: "USD", asOf: "2011-12-20",
    blurb: "Social-media scheduling. Closed a $450k seed in Dec 2011 with $20k MRR. Buffer's own post gives both 'a $5M valuation' and 'investors owned about 14%', which don't square ($450k at $5M post is 9%); the model uses $5M. Reached $385k MRR and a Series A three years later.",
    v: { raise: 450000, pre: 4550000, cash: 20000, mrr: 20000, growth: 7.4, margin: 80, costs: 25000, costGrowth: 4, target: 385000 },
    src: { raise: "Buffer blog, Dec 2011", mrr: "Buffer blog: '$20,000 in monthly revenue'", target: "MRR at the Series A, Oct 2014" },
    derived: { pre: "'$5M valuation' (post assumed) − raise", growth: "$20k (Dec 2011) → $111k (Dec 2013), as a monthly rate; hindsight" },
    est: { cash: "not stated at close; 'a few hundred dollars' was months earlier", margin: "typical SaaS", costs: "team of about 5 in 2012; not published", costGrowth: "team grew 7→24 by 2014" },
    cites: [{ label: "Buffer: the investors in our $450,000 seed round", url: "https://buffer.com/resources/the-17-awesome-investors-in-our-400000-seed-round-and-how-we-met-them/" }, { label: "Buffer: raising $3.5M, valuation and term sheet", url: "https://buffer.com/resources/raising-3-5m-funding-valuation-term-sheet/" }, { label: "Buffer: December 2013 report ($111k MRR)", url: "https://buffer.com/resources/the-buffer-awesome-plan-report-for-december-2013-178792-revenue-and-2-7-growth/" }] },

  { id: "bufferA", name: "Buffer (2014 Series A)", industry: "saas", stage: "seriesA", region: "us", ccy: "USD", asOf: "2014-10-27",
    blurb: "The same company three years on: $3.5M at $60M post-money with $385k MRR, $1M in the bank and six months of profit, all published by the founders with the term sheet. Only $1M went into the company; $2–2.5M bought out founders and early staff, which this forecast doesn't separate.",
    v: { raise: 3500000, pre: 56500000, cash: 1000000, mrr: 385000, growth: 13.1, margin: 80, costs: 300000 },
    src: { raise: "Buffer blog", pre: "Buffer blog: $56.5M pre-money", cash: "Buffer blog: ~$1M in the bank", mrr: "Buffer blog: ~$385k monthly revenue" },
    derived: { growth: "$112k (Dec 2013) → $385k (Oct 2014), as a monthly rate", costs: "'profitable for six months' ⇒ under gross profit" },
    est: { margin: "typical SaaS" },
    cites: [{ label: "Buffer: raising $3.5M, valuation and term sheet", url: "https://buffer.com/resources/raising-3-5m-funding-valuation-term-sheet/" }, { label: "TechCrunch, Oct 2014", url: "https://techcrunch.com/2014/10/27/buffer-wants-to-raise-3-5m-at-a-60m-valuation-heres-the-term-sheet" }] },

  { id: "baremetrics", name: "Baremetrics (2014)", industry: "saas", stage: "seed", region: "us", ccy: "USD", asOf: "2014-09-29",
    blurb: "SaaS analytics. Bootstrapped to $20k a month and profitable, then took $500k on a SAFE with a $10M cap from General Catalyst to hire three people. The 16% growth is July 2014's rate; July to September was slower.",
    v: { raise: 500000, pre: 9500000, cash: 30000, mrr: 20000, growth: 16, margin: 80, costs: 15000, costGrowth: 5, target: 80000 },
    src: { raise: "Baremetrics blog, Sep 2014", mrr: "Baremetrics blog: '$20,000/mo'", growth: "July 2014 update: over 16% m/m" },
    derived: { pre: "$10M cap (post assumed) − raise", costs: "'profitable' at $20k revenue and ~80% margin ⇒ under $16k" },
    est: { cash: "not published; profitable and bootstrapped", margin: "typical SaaS", costGrowth: "three hires planned", target: "no milestone published" },
    cites: [{ label: "Baremetrics: Stripe, $500,000 and Baremetrics", url: "https://baremetrics.com/blog/stripe-500000-baremetrics" }, { label: "Inside Baremetrics, July 2014", url: "https://baremetrics.com/blog/inside-baremetrics-july-2014" }, { label: "Indie Hackers interview, Josh Pigford", url: "https://www.indiehackers.com/interview/6647b9f67d" }] },

  { id: "convertkit", name: "ConvertKit (2016)", industry: "saas", stage: "seed", region: "us", ccy: "USD", asOf: "2016-02-01",
    blurb: "Email marketing. In Feb 2016 it was at a $1.8M run rate, growing over 20% a month, barely profitable with $30k in the bank and 14 staff, and was offered $500k at about $15M pre-money. The founder turned it down; four months later it made $162k profit in a month. Load it to see what the round he declined would have done.",
    v: { raise: 500000, pre: 15000000, cash: 30000, mrr: 150000, growth: 20, margin: 80, costs: 120000 },
    src: { raise: "founder's post: the offer he declined", pre: "founder's post: ~$15M pre (8–9× ARR)", cash: "founder's post: ~$30k", growth: "founder's post: over 20% a month" },
    derived: { mrr: "$1.8M run rate ÷ 12", costs: "'barely profitable' ⇒ costs ≈ gross profit" },
    est: { margin: "typical SaaS" },
    cites: [{ label: "Nathan Barry: Profit (Jun 2016)", url: "https://nathanbarry.com/profit/" }, { label: "Nathan Barry: growing ConvertKit to $5,020 MRR", url: "https://medium.com/@nathanbarry/growing-convertkit-to-5-020-in-monthly-recurring-revenue-91f10094d8a1" }] },

  { id: "gumroad15", name: "Gumroad (2015)", industry: "ecommerce", stage: "seriesA", region: "us", ccy: "USD", asOf: "2015-06-30",
    blurb: "Creator commerce, after a $7M Series A and a failed Series B. In June 2015 it made $89k revenue at a 19% gross margin and spent $364k: a $351k monthly loss. The founder cut the team to one; a year later it was profitable on $32k of costs. The best real example of a burn that couldn't be raised away.",
    v: { raise: 0, cash: 6000000, mrr: 89000, growth: 5.8, margin: 19.1, costs: 364000 },
    src: { raise: "Series B attempt failed", mrr: "founder's essay: Jun 2015 revenue", costs: "founder's essay: Jun 2015 operating costs" },
    derived: { cash: "'under 18 months of runway' in Jan 2015 at ~$351k net burn ⇒ at most ~$6.3M", growth: "Jun 2015 → Jun 2016 revenue, as a monthly rate; hindsight", margin: "gross profit $17k ÷ revenue $89k" },
    cites: [{ label: "Sahil Lavingia: Reflecting on my failure", url: "https://sahillavingia.com/reflecting" }] },

  { id: "gumroad21", name: "Gumroad (2021 crowd round)", industry: "ecommerce", stage: "seriesA", region: "us", ccy: "USD", asOf: "2021-02-28", crowd: true,
    blurb: "Same company, rebuilt: $4.9M revenue in 2020, profitable, one employee, $5.4M cash. Offered up to $5M to the crowd on a SAFE at a $100M cap, with audited numbers on EDGAR.",
    v: { raise: 5000000, pre: 95000000, cash: 5368884, mrr: 410326, growth: 3.2, margin: 26.6, costs: 85012 },
    src: { raise: "Form C: maximum offering", cash: "Form C: cash at 28 Feb 2021" },
    derived: { pre: "$100M cap (post assumed) − raise", mrr: "FY2020 revenue $4,923,912 ÷ 12", growth: "FY2019→20 revenue +45%, as a monthly rate", margin: "FY2020 (revenue − cost of revenue) ÷ revenue", costs: "(FY2020 gross profit − net income) ÷ 12" },
    cites: [{ label: "Gumroad Form C, SEC EDGAR", url: "https://www.sec.gov/Archives/edgar/data/1532978/000153297821000001/gumroadformc.pdf" }] },

  { id: "ghost", name: "Ghost (2013)", industry: "saas", stage: "preseed", region: "uk", ccy: "USD", asOf: "2013-10-14",
    blurb: "Open-source publishing, funded by Kickstarter instead of investors: $314,926 received, $156,935 spent on startup costs, leaving $157,991 against $21,578 a month in costs — 'just over 7 months'. Its paid hosting turned profitable in month 11.",
    v: { raise: 0, cash: 157991, mrr: 0, revStart: 3, revStartMrr: 2000, growth: 28, margin: 91, costs: 21578 },
    src: { raise: "no investors; Kickstarter-funded", cash: "Ghost: operating budget after startup costs", mrr: "paid hosting not launched yet", costs: "Ghost: salaries, hosting and software" },
    derived: { growth: "rate that reaches break-even by month 11 of paid hosting, when Ghost turned profitable", margin: "hosting $3,043 vs $34,252 MRR (Apr 2015)" },
    est: { revStart: "paid hosting launched a few months later", revStartMrr: "first paid month not published" },
    cites: [{ label: "Ghost: two years in", url: "https://ghost.org/changelog/year-2/" }, { label: "Ghost: April 2015 update", url: "https://ghost.org/changelog/april-2015-update/" }] },

  { id: "plausible", name: "Plausible (bootstrapped)", industry: "saas", stage: "preseed", region: "eu", ccy: "USD", asOf: "2020-02-29",
    blurb: "Privacy-first analytics, two founders, no investors. Published every month's MRR: $403 in Feb 2020, $22,290 in Apr 2021, $83,637 in Jun 2022. The founders were $50k down on personal savings before $10k MRR, so that $50k is modelled as the cash available. Load it to see what a raise would have looked like.",
    v: { raise: 0, cash: 50000, mrr: 403, growth: 33, margin: 85, costs: 2500, costGrowth: 5, target: 10000 },
    src: { raise: "self-funded, no investors", mrr: "Plausible blog, Feb 2020" },
    derived: { growth: "$403 (Feb 2020) → $22,290 (Apr 2021), as a monthly rate; hindsight", target: "where the founders said their savings stopped draining" },
    est: { cash: "the ~$50k of savings the founders ended up spending", margin: "hosting only", costs: "servers and tools; no salaries until Sep 2020", costGrowth: "second person joined Mar 2020" },
    cites: [{ label: "Plausible: how we built a $1M ARR open-source SaaS", url: "https://plausible.io/blog/open-source-saas" }, { label: "Indie Hackers AMA, Apr 2021", url: "https://www.indiehackers.com/post/from-400-to-22k-mrr-in-one-year-with-plausible-a-google-analytics-alternative-ama-776a4803b7" }] },

  { id: "transistor", name: "Transistor (bootstrapped)", industry: "saas", stage: "preseed", region: "us", ccy: "USD", asOf: "2018-08-31",
    blurb: "Podcast hosting. Launched with 46 paying customers and about $1,400 a month, and hit $20,000 a month a year later, four years ahead of the founders' own model. The founders kept their day jobs, so costs were tiny.",
    v: { raise: 0, cash: 10000, mrr: 1400, growth: 24.8, costs: 1500, target: 20000 },
    src: { raise: "self-funded", mrr: "Transistor: first month", target: "Transistor: $20k a month a year after launch" },
    derived: { growth: "$1,400 → $20,000 over 12 months, as a monthly rate" },
    est: { cash: "self-funded; not published", costs: "founders kept day jobs; hosting and tools only" },
    cites: [{ label: "Transistor: four years ago we launched", url: "https://transistor.fm/anniversary/" }] },

  { id: "bannerbear", name: "Bannerbear (bootstrapped)", industry: "saas", stage: "preseed", region: "us", ccy: "USD", asOf: "2020-04-30",
    blurb: "Image-generation API, one founder living on about two years of savings after 12 failed products in 12 months. Went from $488 to $10,455 MRR in about nine months.",
    v: { raise: 0, cash: 40000, mrr: 488, growth: 40.6, costs: 3000, target: 10000 },
    src: { raise: "funded from personal savings", mrr: "Bannerbear: Mar–Apr 2020", target: "Bannerbear: $10k MRR, Jan 2021" },
    derived: { growth: "$488 → $10,455 over about 9 months, as a monthly rate" },
    est: { cash: "'about two years of savings', amount not stated", costs: "one founder's living costs" },
    cites: [{ label: "Bannerbear: journey to $10k MRR", url: "https://www.bannerbear.com/journey-to-10k-mrr/" }] },

  { id: "tally", name: "Tally (bootstrapped)", industry: "saas", stage: "preseed", region: "eu", ccy: "USD", asOf: "2021-03-31",
    blurb: "Form builder from Belgium, two founders, never raised. $1k MRR in Mar 2021, $10k by Feb 2022 and $100k by Feb 2024 with a team of three.",
    v: { raise: 0, cash: 20000, mrr: 1000, growth: 23.3, costs: 2000, target: 10000 },
    src: { raise: "no external funding", mrr: "Tally blog: Mar 2021", target: "Tally blog: $10k MRR, Feb 2022" },
    derived: { growth: "$1k (Mar 2021) → $10k (Feb 2022), as a monthly rate" },
    est: { cash: "not published", costs: "two founders, no salaries published" },
    cites: [{ label: "Tally: our bootstrapped journey to $100K MRR", url: "https://blog.tally.so/our-bootstrapped-journey-towards-100k-mrr/" }] },

  { id: "balsamiq", name: "Balsamiq (2008)", industry: "saas", stage: "preseed", region: "eu", ccy: "USD", asOf: "2009-01-03",
    blurb: "Wireframing software, one founder in Italy, $0 raised. Made $162,302 in its first 196 days, $39,000 of it in December 2008 alone, against $29,574 of expenses. The founder paid himself a tenth of the previous month's revenue.",
    v: { raise: 0, cash: 132728, mrr: 39000, growth: 15, margin: 95, costs: 4593 },
    src: { raise: "$0 raised", mrr: "Balsamiq: December 2008 revenue" },
    derived: { cash: "revenue $162,302 − expenses $29,574 through Jan 2009", growth: "rough: average month vs December 2008", costs: "$29,574 of expenses over 196 days, per month" },
    est: { margin: "downloadable software, almost no cost per sale" },
    cites: [{ label: "Balsamiq: a look back at 2008", url: "https://balsamiq.com/blog/a-look-back-at-2008/" }] },

  { id: "calcom", name: "Cal.com (2022 Series A)", industry: "saas", stage: "seriesA", region: "us", ccy: "USD", asOf: "2022-05-26",
    blurb: "Open-source scheduling. Raised a $7.4M seed eight months after first code and a $25M Series A in Apr 2022 with about $15k MRR and $60–70k monthly burn. Valuation undisclosed; the interviewer's guess was about $150M pre-money.",
    v: { raise: 25000000, pre: 150000000, cash: 5000000, mrr: 15000, growth: 28, margin: 80, costs: 77000 },
    src: { raise: "Series A announcement", mrr: "interview, May 2022 (interviewer's figure)" },
    derived: { growth: "~$600 MRR at launch → ~$15k 13 months later, as a monthly rate", costs: "burn ~$65k + gross profit at 80%" },
    est: { pre: "undisclosed; interviewer's unconfirmed estimate", cash: "most of the $7.4M seed left", margin: "typical SaaS" },
    cites: [{ label: "GetLatka interview, May 2022", url: "https://getlatka.com/companies/calcom/interviews/calcom-bailey-pumfleet-2022" }, { label: "Cal.com: seed announcement", url: "https://cal.com/blog/seed" }] },

  { id: "front", name: "Front (2016, after Series A)", industry: "saas", stage: "seriesA", region: "us", ccy: "USD", asOf: "2016-09-01",
    blurb: "Shared inbox. Raised a $10M Series A from Social Capital in May 2016. The founder's metrics are from Aug/Sep 2016 (about $240k MRR, 1,200 customers) and eleven months later ($700k MRR, 88% gross margin, $250k monthly burn), so the burn is a later figure applied to an earlier month. Valuation never disclosed.",
    v: { raise: 10000000, pre: 40000000, cash: 8000000, mrr: 240000, growth: 10.2, margin: 88, costs: 461000, costGrowth: 3, target: 1000000 },
    src: { raise: "Fortune, May 2016", mrr: "founder interviews, Aug/Sep 2016", margin: "founder interviews (2017)" },
    derived: { growth: "$240k → $700k MRR over 11 months, as a monthly rate", costs: "burn $250k (2017) + gross profit on $240k MRR" },
    est: { pre: "never disclosed", cash: "'~80% of the Series A still in the bank' a year later", costGrowth: "team grew 20→40", target: "Series B deferred; no number given" },
    cites: [{ label: "Fortune, May 2016", url: "https://fortune.com/2016/05/26/front-series-a-social-capital/" }, { label: "first-mrr.com: Front founder interviews", url: "https://first-mrr.com/study/front" }, { label: "The 21-slide Series A deck", url: "https://www.slideshare.net/slideshow/front-app-10million-seriesa-funding/64658936" }] },

  { id: "intercom", name: "Intercom (2011)", industry: "saas", stage: "preseed", region: "us", ccy: "USD", asOf: "2011-11-01",
    blurb: "Customer messaging. Raised $600,000 in late 2011 with a deck whose stated goal was to get the company to profitability, so the milestone here is break-even. Nothing else from that deck is legible.",
    v: { raise: 600000 },
    src: { raise: "Intercom blog: first pitch deck" },
    cites: [{ label: "Intercom: our first pitch deck", url: "https://intercom.com/blog/first-pitch-deck" }] },

  // ───────────── Announced seed rounds: amount public, little else ─────────────
  { id: "sunnyside", name: "Sunnyside (Cutback Coach)", night: true, industry: "healthtech", stage: "seed", region: "us", ccy: "USD", asOf: "2021-02-03",
    blurb: "Drink-tracking and moderation app: the closest funded comparable to BLCKOUT. Raised a $3.1M seed led by Uncork Capital, with the founders of Fitbit and MyFitnessPal as angels, on 'thousands' of beta users and a 29% average drop in weekly drinking after four weeks. No valuation or revenue published. Raised an $11.5M Series A in 2023.",
    v: { raise: 3100000 },
    src: { raise: "Mercom Capital, Feb 2021" },
    cites: [{ label: "Mercom Capital, Feb 2021", url: "https://mercomcapital.com/cutback-coach-raises-3-1-million-for-alcohol-tracking-app/" }, { label: "Built In: $11.5M Series A", url: "https://builtin.com/articles/sunnyside-raises-11m-series-a" }] },

  { id: "sobersidekick", name: "Sober Sidekick", night: true, industry: "healthtech", stage: "seed", region: "us", ccy: "USD", asOf: "2024-10-01",
    blurb: "Sobriety support app. Raised a $2.8M seed in Oct 2024 and a further $7.6M in Dec 2025. Only the amounts are public.",
    v: { raise: 2800000 },
    src: { raise: "Pulse 2.0, Oct 2024" },
    cites: [{ label: "Pulse 2.0, Oct 2024", url: "https://pulse2.com/empathy-health-technologies-2-8-million-seed-raised-for-sober-sidekick-app" }, { label: "BH Business, Dec 2025", url: "https://bhbusiness.com/2025/12/08/sober-sidekick-developer-empathy-health-raises-7-6m/" }] },

  { id: "thursday", name: "Thursday", night: true, industry: "consumer", stage: "seed", region: "uk", ccy: "GBP", asOf: "2021-06-28",
    blurb: "Dating app that only works on Thursdays, with events built around nights out. Raised £2.5M, double what it planned, a month after launch, on 52,000 downloads and 7,500 matches in a day. Jägermeister's venture arm invested. No valuation or revenue published.",
    v: { raise: 2500000 },
    src: { raise: "TechCrunch, Jun 2021" },
    cites: [{ label: "TechCrunch, Jun 2021", url: "https://techcrunch.com/?p=2170771" }] },

  { id: "clubhouse", name: "Clubhouse (2020)", industry: "consumer", stage: "seed", region: "us", ccy: "USD", asOf: "2020-05-20",
    blurb: "Social audio. Raised $12M at a $100M valuation from a16z with somewhere between 1,500 and 5,000 beta users and about 270 daily actives. The clearest example of a round priced on the lead's conviction, not the numbers.",
    v: { raise: 12000000, pre: 88000000, mrr: 0 },
    src: { raise: "CNBC via TechStartups" },
    derived: { pre: "$100M valuation (post assumed) − raise", mrr: "free, invite-only beta" },
    cites: [{ label: "TechStartups, May 2020", url: "https://techstartups.com/2020/05/20/another-startup-valuation-bubble-clubhouse-social-media-app-less-5000-beta-users-already-worth-100-million/" }] },

  { id: "castle", name: "Castle (2015)", industry: "consumer", stage: "preseed", region: "us", ccy: "USD", asOf: "2015-04-21",
    blurb: "Property-management marketplace, Detroit. Raised $270k pre-seed on a 14-slide deck from 2014. Only the amount is legible.",
    v: { raise: 270000 },
    src: { raise: "Model D Media, Apr 2015" },
    cites: [{ label: "Model D Media, Apr 2015", url: "https://modeldmedia.com/castledetroit042115/" }] },

  { id: "levels", name: "Levels (2020)", industry: "healthtech", stage: "seed", region: "us", ccy: "USD", asOf: "2020-11-17",
    blurb: "Glucose monitor plus app. Raised a $12M seed led by a16z on a 45,000-person waitlist with the product still in closed beta. No valuation, revenue or burn published.",
    v: { raise: 12000000, mrr: 0 },
    src: { raise: "Levels press release" },
    derived: { mrr: "closed beta; consumer launch planned for early 2021" },
    cites: [{ label: "Levels press release", url: "https://levels.com/press/levels-raises-12m-in-seed-funding" }, { label: "Levels seed deck (Alexander Jarvis)", url: "https://www.alexanderjarvis.com/levels-pitch-deck-to-raise-12m-seed-round/" }] },

  { id: "oura", name: "Oura (2015)", industry: "hardware", stage: "seed", region: "eu", ccy: "EUR", asOf: "2015-11-11",
    blurb: "Smart ring from Finland. Hit its $100k Kickstarter goal in about 15 hours (~$650k, ~2,400 pre-orders), then raised a €2.1M seed with €460k from the Finnish state funder Tekes. No valuation published; cash was tight enough that salaries were sometimes late.",
    v: { raise: 2100000, mrr: 0 },
    src: { raise: "Nordic9, Nov 2015" },
    derived: { mrr: "rings shipped from end-Nov 2015; Kickstarter pre-orders were one-off" },
    cites: [{ label: "Nordic9, Nov 2015", url: "https://nordic9.com/news/ouraring-raises-eur-2-1-million-seed-funding-round-included-marten-mickos-and-other-prominent-intern-news2533704146" }, { label: "Oura: history of Oura", url: "https://ouraring.com/blog/history-of-oura/" }] },

  { id: "whoop", name: "WHOOP (2014)", industry: "hardware", stage: "seed", region: "us", ccy: "USD", asOf: "2014-06-26",
    blurb: "Fitness wearable. Raised $6M from 14 investors in June 2014 (per its SEC filing) with 11 employees, after a seed reported at $3M–3.4M. No valuation or revenue published.",
    v: { raise: 6000000, costs: 132000 },
    src: { raise: "SEC filing via MassDevice" },
    est: { costs: "11 employees × about $12k a month fully loaded" },
    cites: [{ label: "MassDevice, Jun 2014", url: "https://www.massdevice.com/boston-startup-raises-6m-heart-monitoring-bracelet/" }] },

  { id: "eightsleep", name: "Eight Sleep (2016)", industry: "hardware", stage: "seed", region: "us", ccy: "USD", asOf: "2016-03-15",
    blurb: "Sleep-tracking mattress cover. Raised a $6M seed with YC and Comcast Ventures after 6,000+ Indiegogo pre-orders. No valuation or revenue published.",
    v: { raise: 6000000 },
    src: { raise: "PR Newswire" },
    cites: [{ label: "Eight: $6M seed (PR Newswire)", url: "https://prnewswire.com/news-releases/eight-announces-6-million-seed-round-to-change-the-future-of-sleep-300229491.html" }, { label: "Crowdfund Insider, Mar 2016", url: "https://www.crowdfundinsider.com/2016/03/82455-tech-startup-eight-completes-6m-seed-round-following-indiegogo-success/" }] },

  { id: "monzo", name: "Monzo (2016 crowd)", industry: "fintech", stage: "seed", region: "uk", ccy: "GBP", asOf: "2016-03-03", crowd: true,
    blurb: "Then called Mondo. Sold 3.33% for £1M to 1,861 people in 96 seconds, which values it at about £30M post-money, after £7M from Passion Capital.",
    v: { raise: 1000000, pre: 29030030 },
    src: { raise: "Startups.co.uk" },
    derived: { pre: "£1M ÷ 3.33% = £30.03M post − raise" },
    cites: [{ label: "Startups.co.uk, Mar 2016", url: "https://startups.co.uk/news/start-up-mondo-raises-1m-from-the-crowd-in-just-96-seconds/" }] },

  { id: "revolut", name: "Revolut (2015)", industry: "fintech", stage: "seed", region: "uk", ccy: "USD", asOf: "2015-04-15",
    blurb: "Raised a $2.3M seed led by Balderton just before launch, pitching FX at the interbank rate. No valuation published; the seed was later extended to $4.8M.",
    v: { raise: 2300000, mrr: 0 },
    src: { raise: "Balderton: Revolut at seed" },
    derived: { mrr: "about to launch" },
    cites: [{ label: "Balderton: Revolut at seed", url: "https://www.balderton.com/news/revolut-at-seed-a-revolution-in-the-making/" }] },

  { id: "alan", name: "Alan (2016)", industry: "fintech", stage: "seed", region: "eu", ccy: "EUR", asOf: "2016-10-25",
    blurb: "Digital health insurance, France. Raised over €12M at seed, one of France's biggest, after getting an insurance licence, priced at €55 per member per month. No valuation or customer count published.",
    v: { raise: 12000000 },
    src: { raise: "Alan on Medium: 'more than €12 million'" },
    cites: [{ label: "Alan on Medium, Oct 2016", url: "https://medium.com/alan/alan-the-first-digital-health-insurance-company-in-france-59351fe3a411" }] },

  { id: "frich", name: "Frich (2024)", industry: "fintech", stage: "seed", region: "us", ccy: "USD", asOf: "2024-05-30",
    blurb: "Social money app for Gen Z. Raised a $2.8M seed in May 2024. Only the amount is public.",
    v: { raise: 2800000 },
    src: { raise: "TechCrunch, May 2024" },
    cites: [{ label: "TechCrunch, May 2024", url: "https://techcrunch.com/2024/05/30/meet-frich-an-app-where-gen-z-talks-and-learns-about-money-that-just-raised-2-8m" }] },
]

// ───────────── US Reg CF, 2025–26 filings: the Form C financial table ─────────────
// Each Form C carries the issuer's last two fiscal years (revenue, cost of goods sold, net income, cash).
// The summary table names them only "most recent" and "prior" fiscal year; fy is inferred from the filing and offering dates.
// Kept only if the filing shows real activity (revenue, or a burn worth comparing); all-zero filings were dropped.
type FormC = {
  id: string; name: string; blurb: string; industry: string; stage: Stage; night?: boolean
  cik: string; acc: string; fy: number; site: string
  rev: number; prev: number; cogs: number; ni: number; cash: number
  raise?: number; raiseNote?: string; ask: number // ask = the Form C maximum offering
}
const $ = (n: number) => "$" + Math.round(Math.abs(n)).toLocaleString("en-US")
function formC(f: FormC): Spec {
  const fy = `FY${f.fy}`, pfy = `FY${f.fy - 1}`, filed = 2000 + Number(f.acc.slice(11, 13))
  const v: Partial<Inputs> = { cash: f.cash, mrr: Math.round(f.rev / 12) }
  const src: Notes = { cash: `Form C, most recent fiscal year (${fy}; year inferred from the filing date)` }
  const derived: Notes = {}, est: Notes = {}
  if (f.rev > 0) derived.mrr = `${fy} revenue ${$(f.rev)} ÷ 12`
  else src.mrr = "Form C: revenue $0"
  const gm = f.rev > 0 ? (f.rev - f.cogs) / f.rev * 100 : NaN
  let gp = 0
  if (f.rev > 0 && f.cogs > 0 && gm >= 0) { v.margin = Math.round(gm * 10) / 10; gp = f.rev - f.cogs; derived.margin = `${fy} (revenue − COGS) ÷ revenue` }
  else if (f.rev > 0 && gm < 0) { v.margin = 0; est.margin = `COGS ${$(f.cogs)} exceeded revenue (gross margin ${Math.round(gm)}%); modelled as 0% so costs carry the whole loss` }
  else if (f.rev > 0) { const m = MARGIN[f.industry] ?? 70; v.margin = m; gp = f.rev * m / 100; est.margin = `filing reports no COGS; typical ${m}% for the sector` }
  v.costs = Math.round((gp - f.ni) / 12)
  derived.costs = f.ni < 0 ? `(${fy} loss ${$(f.ni)} + gross profit) ÷ 12, so net burn matches the filing` : `(${fy} gross profit − profit ${$(f.ni)}) ÷ 12`
  if (f.rev > 0 && f.prev > 0) {
    const g = Math.pow(f.rev / f.prev, 1 / 12) - 1
    if (g >= 0) { v.growth = Math.round(g * 1000) / 10; derived.growth = `${pfy}→${fy} revenue +${Math.round((f.rev / f.prev - 1) * 100)}%, as a monthly rate` }
    else { v.growth = 0; est.growth = `revenue fell ${Math.round((1 - f.rev / f.prev) * 100)}% from ${pfy} (${$(f.prev)}); held flat, not the 15% default` }
  }
  v.raise = f.raise ?? f.ask
  src.raise = f.raiseNote ?? "Form C maximum offering (what was asked for); the amount finally raised isn't in this filing"
  const accNo = f.acc.replace(/-/g, "")
  return {
    id: f.id, name: f.name, blurb: f.blurb, industry: f.industry, stage: f.stage, region: "us", ccy: "USD", asOf: `${f.fy}-12-31`, crowd: true, night: f.night,
    v, src, derived, est,
    cites: [
      { label: `Form C financials (${filed} filing, edgar.tools copy of SEC EDGAR)`, url: `https://app.edgar.tools/filing/${f.cik}/${f.acc}/formc` },
      { label: "SEC EDGAR filing index", url: `https://www.sec.gov/Archives/edgar/data/${f.cik}/${accNo}/` },
      { label: "Company website", url: `https://${f.site}` },
    ],
  }
}

const FORM_C: FormC[] = [
  { id: "seniiors", name: "Seniiors", industry: "saas", stage: "seed", cik: "2099096", acc: "0002099096-25-000002", fy: 2024, site: "seniiors.com",
    blurb: "AI care-planning, CRM and family app for senior-living operators, New York, 15 staff. Revenue more than doubled to $224,118 and the loss fell from $449k to $266k; $677k in the bank.",
    rev: 224118, prev: 97351, cogs: 0, ni: -265538, cash: 677350, ask: 5000000 },
  { id: "web3enabler", name: "Web3 Enabler", industry: "saas", stage: "preseed", cik: "2036866", acc: "0002036866-26-000001", fy: 2025, site: "web3enabler.com",
    blurb: "Crypto and stablecoin payments that run inside Salesforce, sold to businesses, Florida, five staff. First $105,000 of revenue cost $164,260 to deliver; lost $228,072 and had $17,060 left.",
    rev: 105000, prev: 0, cogs: 164260, ni: -228072, cash: 17060, ask: 250000 },
  { id: "uplyft", name: "UpLyft (DME Innovations)", industry: "healthtech", stage: "seed", cik: "1818414", acc: "0001818414-25-000004", fy: 2024, site: "myuplyft.com",
    blurb: "Seated self-transfer device (bed to wheelchair) for homes and care facilities, San Diego, six staff. Revenue grew 27% to $368,709 at a 13% gross margin; the loss grew to $1.62M with $3.4M of debt.",
    rev: 368709, prev: 290487, cogs: 322151, ni: -1622213, cash: 113092, ask: 618000 },
  { id: "tapouts", name: "tapouts", industry: "consumer", stage: "seed", cik: "2105780", acc: "0002105780-26-000001", fy: 2025, site: "tapouts.com",
    blurb: "Weekly group coaching for kids' confidence and emotional skills, $39 a week to parents, Venice CA, six staff. Revenue almost quadrupled to $1.78M at a 63% gross margin; still lost $2.06M. Says 50K+ families.",
    rev: 1783095, prev: 467569, cogs: 663183, ni: -2060119, cash: 328074, ask: 1235000 },
  { id: "hightag", name: "Hightag", industry: "consumer", stage: "preseed", cik: "2059596", acc: "0002059596-25-000003", fy: 2024, site: "hightag.com",
    blurb: "Cameras at bike parks and ski areas that film riders automatically, sold as app day passes, Bentonville, three staff. Revenue grew from $3,356 to $22,963; lost $76,648 with $113,529 in the bank.",
    rev: 22963, prev: 3356, cogs: 0, ni: -76648, cash: 113529, ask: 1234999 },
  { id: "curiouser", name: "Curiouser.AI", industry: "ai", stage: "preseed", cik: "2101918", acc: "0002101918-25-000001", fy: 2024, site: "curiouser.ai",
    blurb: "'Reflective AI' writing tool for founders and executives at $25 a month, Salt Lake City, five staff. No revenue yet; lost $169,517 and was down to $1,895 in cash when it filed.",
    rev: 0, prev: 0, cogs: 0, ni: -169517, cash: 1895, ask: 1235000 },
  { id: "sirocco", name: "Sirocco Energy", industry: "hardware", stage: "preseed", cik: "1881536", acc: "0001881536-26-000002", fy: 2024, site: "siroccoenergy.com",
    blurb: "Small wind turbines sold or leased to industrial and business sites, Palo Alto, five staff, pilot stage. No revenue; lost $208,576 with $25,086 in cash and $1.38M of long-term debt.",
    rev: 0, prev: 0, cogs: 0, ni: -208576, cash: 25086, ask: 124000 },
  { id: "solsten", name: "Solsten", industry: "ai", stage: "seriesA", cik: "2093811", acc: "0002093811-26-000002", fy: 2024, site: "solsten.io",
    blurb: "Psychology-based audience data and AI models for game studios and brands, St. Paul, 20 staff. Revenue grew 13% to $2.57M at a 44% gross margin while it cut the loss from $12.9M to $8.0M; cash fell from $11.3M to $3.0M. What a VC-funded company looks like when it turns to the crowd.",
    rev: 2573422, prev: 2283446, cogs: 1447865, ni: -7992695, cash: 2976732, ask: 1235000 },
  { id: "watershed", name: "Watershed Medical", industry: "healthtech", stage: "seed", cik: "2092749", acc: "0002092749-25-000002", fy: 2024, site: "watershedtx.com",
    blurb: "Drug for bladder cancer delivered straight into the bladder, still in development, Bellevue WA, seven staff. No revenue; lost $1.66M and had $383,160 in cash.",
    rev: 0, prev: 0, cogs: 0, ni: -1659161, cash: 383160, ask: 5000000 },
  { id: "unclewaithleys", name: "Uncle Waithley's", night: true, industry: "ecommerce", stage: "preseed", cik: "1962791", acc: "0001962791-25-000002", fy: 2024, site: "unclewaithleys.com",
    blurb: "Scotch-bonnet ginger beer sold on Amazon, at Whole Foods Harlem and to bars, New York, three staff. Revenue grew 44% to $222,494, but each can cost more to make than it sold for; lost $347,732.",
    rev: 222494, prev: 154883, cogs: 247083, ni: -347732, cash: 23566, ask: 124000 },
  { id: "busa", name: "BUSA", night: true, industry: "ecommerce", stage: "preseed", cik: "1965472", acc: "0001965472-26-000001", fy: 2025, site: "shakeyourbusa.com",
    blurb: "Bottled oat-milk espresso martini sold online, La Jolla, two staff. Revenue grew 50% to $194,504 at a 40% gross margin; lost $242,173 and reported $0 in cash.",
    rev: 194504, prev: 129515, cogs: 116152, ni: -242173, cash: 0, ask: 780000 },
  { id: "felene", name: "Felene Vodka", night: true, industry: "ecommerce", stage: "preseed", cik: "2099263", acc: "0002099263-25-000001", fy: 2024, site: "felenevodka.com",
    blurb: "Vodka brand, Denver, three staff. Revenue grew 52% to $246,980 at a 51% gross margin and the loss narrowed to $113,966; $27,301 in the bank.",
    rev: 246980, prev: 162935, cogs: 121124, ni: -113966, cash: 27301, ask: 1235000 },
  { id: "rmbr", name: "RMBR Kombucha", industry: "ecommerce", stage: "seed", cik: "2085405", acc: "0002085405-26-000001", fy: 2024, site: "drinkrmbr.com",
    blurb: "Canned green-tea kombucha sold online and in grocery stores, Chicago, three staff. Revenue grew 37% to $724,435 at a 48% gross margin; went from a $58,767 profit to a $94,082 loss.",
    rev: 724435, prev: 528232, cogs: 374780, ni: -94082, cash: 18361, ask: 250000 },
  { id: "westlake", name: "Westlake Brewing", night: true, industry: "ecommerce", stage: "seed", cik: "1716533", acc: "0001716533-25-000005", fy: 2024, site: "westlakebeer.com",
    blurb: "Craft brewery, Dallas, three staff. Revenue slipped from $445,419 to $414,362 at a 79% gross margin; lost $283,281 with $12,116 in cash and $1.1M of debt.",
    rev: 414362, prev: 445419, cogs: 87545, ni: -283281, cash: 12116, ask: 550000 },
  { id: "buildclub", name: "BuildClub", industry: "ai", stage: "seed", cik: "1971963", acc: "0001971963-25-000006", fy: 2023, site: "buildclub.com",
    blurb: "Miami, seven staff, now sells AI training and managed 'digital employees' to mid-market firms. Revenue dropped from $1.37M to $119,998 in a year while it lost $1.40M. The StartEngine round closed at $124,660. A warning case for a pivot mid-raise.",
    rev: 119998, prev: 1365031, cogs: 64846, ni: -1399990, cash: 375132, ask: 4077332, raise: 124660, raiseNote: "Form C-U: $124,659.54 closed" },
  { id: "bloomy", name: "Bloomy", industry: "consumer", stage: "preseed", cik: "2103219", acc: "0002103219-26-000001", fy: 2025, site: "joinbloomy.com",
    blurb: "Marketplace for wellness events (yoga, breathwork, meditation), Calabasas, one employee. Revenue grew from $7,131 to $35,992 almost without cost of sales; it lost only $25,216 and had $45,666 in the bank. What a lean solo start looks like.",
    rev: 35992, prev: 7131, cogs: 66, ni: -25216, cash: 45666, ask: 300000 },
  { id: "asarasi", name: "Asarasi", industry: "ecommerce", stage: "seed", cik: "1749594", acc: "0001749594-26-000004", fy: 2025, site: "asarasi.com",
    blurb: "Organic sparkling 'tree water' sold by subscription and to retailers, one employee. Revenue nearly halved from $509,804 to $269,393 at a 44% gross margin; the loss narrowed to $124,958. Eleven years old and still crowd-funded through notes.",
    rev: 269393, prev: 509804, cogs: 152009, ni: -124958, cash: 105551, ask: 618000 },
  { id: "afterschoolhq", name: "AfterSchool HQ", industry: "saas", stage: "seed", cik: "2098003", acc: "0002098003-25-000001", fy: 2024, site: "go.afterschoolhq.com",
    blurb: "Software for after-school programmes (enrolment, payments, attendance, grant reports), sold to programmes, districts and cities, Indiana, six staff. Revenue grew 71% to $827,922 at a 96% gross margin, but it lost $1.57M; $1.41M in the bank.",
    rev: 827922, prev: 483966, cogs: 33362, ni: -1566257, cash: 1412293, ask: 1235000 },
  { id: "totem", name: "Totem", night: true, industry: "hardware", stage: "seed", cik: "2097979", acc: "0002097979-25-000001", fy: 2024, site: "totemlabs.com",
    blurb: "Totem Compass, a friend-finder that works without phone signal, sold to festival-goers. First year of sales: $979,866 of revenue, but hardware costs ate almost all of it (0.6% gross margin) and it lost $1.12M with $55k left. Seven staff. Says 68,343 users in 80 countries.",
    rev: 979866, prev: 0, cogs: 973554, ni: -1122585, cash: 55136, ask: 1200000 },
  { id: "gosun", name: "GoSun", industry: "hardware", stage: "seed", cik: "1706024", acc: "0001706024-25-000006", fy: 2024, site: "gosun.co",
    blurb: "Solar cookers, coolers and chargers, Cincinnati, 11 staff. Revenue slipped from $2.82M to $2.60M at a 46% gross margin and it lost $1.22M; cash fell from $1.09M to $457k. Says 180,000+ customers. A hardware brand eight years in, still raising from the crowd.",
    rev: 2600039, prev: 2818617, cogs: 1403739, ni: -1220051, cash: 456536, ask: 3000000 },
  { id: "qnetic", name: "Qnetic", industry: "hardware", stage: "seed", cik: "1959002", acc: "0001872856-25-000062", fy: 2023, site: "qnetic.energy",
    blurb: "Flywheel energy storage for the grid, New York, ten staff, no revenue and production not before late 2027. Lost $818k and closed $2.12M on Wefunder, one of the bigger crowd rounds for deep tech.",
    rev: 0, prev: 0, cogs: 0, ni: -818451, cash: 1254185, ask: 2500000, raise: 2124626, raiseNote: "Form C-U: $2,124,626 closed" },
  { id: "spearhead", name: "Spearhead Spirits", night: true, industry: "ecommerce", stage: "seed", cik: "2036784", acc: "0002036784-25-000003", fy: 2023, site: "spearheadspirits.com",
    blurb: "African-made premium spirits (gin, vodka, agave) sold to bars, shops and distributors, West Hollywood, five staff. Revenue jumped from $37,609 to $892,013, but it lost $1.76M and carried $4.3M of short-term debt. The crowd round closed at only $159,477.",
    rev: 892013, prev: 37609, cogs: 363055, ni: -1762257, cash: 196358, ask: 1235000, raise: 159477, raiseNote: "Form C-U: $159,477 closed" },
  { id: "musaffa", name: "Musaffa", industry: "fintech", stage: "seed", cik: "1966710", acc: "0001872856-26-000030", fy: 2024, site: "musaffa.com",
    blurb: "Halal (Shariah-compliant) stock screening and investing app, New York, 35 staff. Revenue grew from $34,091 to $171,295, but costs of revenue were higher still and it lost $2.53M. Says 600,000+ investors. Closed $796,931 from the crowd.",
    rev: 171295, prev: 34091, cogs: 215071, ni: -2534975, cash: 392443, ask: 2000000, raise: 796931, raiseNote: "Form C-U: $796,931 closed" },
  { id: "artly", name: "Artly (Blue Hill Tech)", industry: "hardware", stage: "seed", cik: "1936104", acc: "0001872856-26-000008", fy: 2025, site: "artly.ai",
    blurb: "Robot baristas and bartenders for cafés and venues, Seattle, 20 staff. Revenue grew 14% to $1.99M at a 39% gross margin; it lost $2.80M and had $2.86M in the bank. Says 30+ robots deployed.",
    rev: 1989640, prev: 1744772, cogs: 1222497, ni: -2795112, cash: 2862315, ask: 4999999 },
  { id: "yousolar", name: "YouSolar", industry: "hardware", stage: "seed", cik: "1762157", acc: "0001762157-26-000004", fy: 2024, site: "yousolar.com",
    blurb: "Home solar-and-battery 'nanogrid', Santa Clara, eight staff. Revenue fell from $171,566 to $72,345, costs of goods were nearly four times revenue, and it lost $2.21M with $29,607 left and $8M of debt. A warning case for hardware burn.",
    rev: 72345, prev: 171566, cogs: 272875, ni: -2212205, cash: 29607, ask: 1700000 },
  { id: "halcium", name: "Halcium Energy", industry: "hardware", stage: "preseed", cik: "1869754", acc: "0001869754-25-000010", fy: 2024, site: "halcium.com",
    blurb: "Rooftop wind turbine for buildings, Utah, one employee, still at prototype stage. No revenue, lost $315,698 and had $158,796 in cash, mostly funded by $1.14M of long-term debt.",
    rev: 0, prev: 0, cogs: 0, ni: -315698, cash: 158796, ask: 467210 },
  { id: "octane", name: "Octane Coffee (Automated Coffee Shop)", industry: "hardware", stage: "seed", cik: "1833099", acc: "0001833099-25-000017", fy: 2024, site: "getoctanecoffee.com",
    blurb: "App-ordered coffee made by an automated shop, near Milwaukee, 12 staff. Revenue grew from $29,890 to $77,154 at an 8% gross margin; the loss widened to $1.12M while cash rose to $649k.",
    rev: 77154, prev: 29890, cogs: 70635, ni: -1117672, cash: 648667, ask: 618000 },
  { id: "kara", name: "Kara Water", industry: "hardware", stage: "seed", cik: "2003387", acc: "0002003387-25-000005", fy: 2024, site: "karawater.com",
    blurb: "Countertop machines that make drinking water from air, New York, two staff. Revenue grew 15% to $824,253 at a 48% gross margin; it lost $467,334 and leaned on $1.81M of short-term debt.",
    rev: 824253, prev: 714166, cogs: 428698, ni: -467334, cash: 278381, ask: 3600845 },
  { id: "cuminclub", name: "The Cumin Club", industry: "ecommerce", stage: "seed", cik: "1882693", acc: "0001665160-25-001347", fy: 2023, site: "thecuminclub.com",
    blurb: "Freeze-dried Indian meal boxes by subscription, Chicago, five staff. Revenue held around $3.4–3.6M at a 40% gross margin, loss $1.19M, $3.6M of short-term debt. Closed $588,514 on StartEngine. Says 3M+ meals served.",
    rev: 3406055, prev: 3592797, cogs: 2036112, ni: -1189005, cash: 159875, ask: 1234993, raise: 588514, raiseNote: "Form C-U: $588,514 closed" },
  { id: "mydiabetes", name: "My Diabetes Health", industry: "healthtech", stage: "seed", cik: "2069898", acc: "0002069898-25-000003", fy: 2024, site: "mydiabetestutor.com",
    blurb: "Virtual diabetes education with clinicians, paid for by patients, providers, payers and employers, California, three staff. Revenue nearly doubled to $1.28M at a 62% gross margin, but it lost $1.75M and had $130,792 left.",
    rev: 1284953, prev: 673567, cogs: 486929, ni: -1754639, cash: 130792, ask: 1234999 },
  { id: "eliaz", name: "Eliaz Therapeutics", industry: "healthtech", stage: "seed", cik: "2042609", acc: "0002042609-25-000007", fy: 2024, site: "eliaztherapeutics.com",
    blurb: "Blood-filtering device for sepsis, not yet approved, California, five staff, NIH-funded research. No revenue, lost $954,869, $32,814 in cash and $6.2M of debt. What pre-revenue medtech looks like on paper.",
    rev: 0, prev: 0, cogs: 0, ni: -954869, cash: 32814, ask: 2490574 },
  { id: "qube", name: "Qube Money", industry: "fintech", stage: "seed", cik: "1888699", acc: "0001888699-25-000010", fy: 2024, site: "qubemoney.com",
    blurb: "Envelope-budgeting app linked to your bank, Utah, four staff. Revenue fell from $2.72M to $1.77M, costs of revenue exceeded it, and it lost $2.59M. A warning case: revenue that costs more than it earns.",
    rev: 1769074, prev: 2716043, cogs: 1873498, ni: -2593577, cash: 626242, ask: 5000000 },
  { id: "retokens", name: "REtokens", industry: "fintech", stage: "preseed", cik: "1993844", acc: "0001993844-25-000004", fy: 2024, site: "retokens.com",
    blurb: "Turns real-estate ownership into digital securities for sponsors, plus a marketplace for investors, Spokane, five staff. First revenue $45,001, below its costs of revenue; lost $825,040 with $402,854 in the bank.",
    rev: 45001, prev: 0, cogs: 72761, ni: -825040, cash: 402854, ask: 1235000 },
]
SPECS.push(...FORM_C.map(formC))

// Intercom's deck goal was profitability: the milestone is break-even revenue
const intercom = SPECS.find(s => s.id === "intercom")!
{ const costs = Math.round(600000 / 18 / 100) * 100; intercom.v.target = Math.round(costs / 0.8 / 1000) * 1000; intercom.derived = { target: "deck goal: profitability ⇒ revenue that covers costs" } }

export const REAL_CASES: Record<string, RealCase> = Object.fromEntries(SPECS.map(s => [s.id, fill(s)]))
