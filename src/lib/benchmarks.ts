// Industry benchmarks for early-stage rounds. Every number is a published median; nothing here is derived
// except where a row says "proxy". Full sourcing: reports/Startup funding benchmarks by industry.md

export type BRegion = "us" | "eu"
export type Stage = "preseed" | "seed" | "seriesA"
export type StageRow = { round: number | null; pre: number | null; post?: number | null; dilution: number | null; n: number | null; src: string }
type Row = { label: string; seed: StageRow; seriesA: StageRow; seedToA?: number | null; s2aSrc?: string; ownA?: number | null; note?: string }

const M = 1e6

export const SOURCES: Record<string, { title: string; url: string; period: string }> = {
  carta: { title: "Carta Round Benchmarking Explorer", url: "https://carta.com/data/explore/round-benchmarking/", period: "Q3 2025–Q2 2026, US priced rounds" },
  carta_ai_seed: { title: "Carta: hottest startup sectors at seed", url: "https://carta.com/data/linkedin-hottest-startup-sectors-seed-2025/", period: "12 months to Oct 2025" },
  carta_spm: { title: "Carta State of Private Markets Q1 2026", url: "https://carta.com/data/state-of-private-markets-q1-2026-full-report/", period: "Q1 2026" },
  carta_edtech: { title: "Carta: seed dilution by industry", url: "https://carta.com/data/linkedin-seed-dilution-20-percent-by-industry/", period: "2024" },
  carta_time: { title: "Carta: time between rounds", url: "https://carta.com/data/linkedin-time-between-startup-rounds-improving/", period: "Q4 2025" },
  carta_time_ai: { title: "Carta: time between rounds, AI vs non-AI", url: "https://carta.com/data/linkedin-time-between-rounds-ai-vs-non-ai/", period: "2025" },
  carta_own: { title: "Carta: founder ownership after Series A", url: "https://carta.com/data/linkedin-founding-team-ownership-after-series-a/", period: "raised 2023–2025, n=9,304" },
  carta_own_seed: { title: "Carta Founder Ownership Report 2026", url: "https://carta.com/data/founder-ownership-2026/", period: "rounds 2021–2025" },
  carta_preseed: { title: "Carta: State of Pre-Seed 2025", url: "https://carta.com/data/state-of-pre-seed-2025/", period: "2025, n=50,316 SAFEs/notes" },
  pb_eu_q3: { title: "PitchBook Q3 2025 European VC Valuations (summary)", url: "https://developmentcorporate.com/saas/european-vc-valuations-2025-data-driven-analysis/", period: "Q3 2025 YTD" },
  pb_eu_q1: { title: "PitchBook Q1 2025 European VC Valuations", url: "https://files.pitchbook.com/website/files/pdf/Q1_2025_European_VC_Valuations_Report_19303.pdf", period: "Q1 2025" },
  beauhurst: { title: "Beauhurst The Deal 2026", url: "https://about.beauhurst.com/pdf/the-deal-2026.pdf", period: "2025" },
  ecb: { title: "ECB euro reference rates", url: "https://www.ecb.europa.eu/stats/shared/pdf/eurofxref.pdf", period: "4 Nov 2026" },
}

const R = (round: number | null, pre: number | null, dilution: number | null, n: number | null, src: string, post: number | null = null): StageRow =>
  ({ round: round == null ? null : round * M, pre: pre == null ? null : pre * M, post: post == null ? null : post * M, dilution, n, src })

const US: Record<string, Row> = {
  all: { label: "All industries", seed: R(4.21, 17.4, .20, 1500, "carta", 22.2), seriesA: R(13.91, 56.1, .19, 1208, "carta", 71.7), seedToA: 1.9, s2aSrc: "carta_time", ownA: .356 },
  saas: { label: "SaaS / B2B software", seed: R(4.59, 20.0, .193, 660, "carta", 24.9), seriesA: R(15.08, 67.4, .184, 434, "carta", 84.4), seedToA: 2.2, s2aSrc: "carta_time_ai", ownA: .375 },
  fintech: { label: "Fintech", seed: R(4.32, 18.0, .202, 116, "carta", 22.3), seriesA: R(11.61, 63.4, .167, 96, "carta", 76.8), ownA: .375 },
  biotech: { label: "Biotech", seed: R(3.5, 13.0, .21, 143, "carta", 16.1), seriesA: R(16.0, 38.6, .266, 133, "carta", 60.9), ownA: .305 },
  medical_devices: { label: "Medical devices", seed: R(2.73, 11.5, .206, 30, "carta", 13.9), seriesA: R(5.78, 22.9, .203, 42, "carta", 31.1), ownA: .305 },
  healthtech: { label: "Healthtech", seed: R(3.85, 15.5, .20, 124, "carta", 19.3), seriesA: R(13.66, 50.0, .20, 160, "carta", 64.9) },
  hardware: { label: "Hardware / deeptech", seed: R(6.0, 25.0, .201, 155, "carta", 31.0), seriesA: R(20.99, 80.0, .197, 117, "carta", 102.9), ownA: .305 },
  consumer: { label: "Consumer / marketplace", seed: R(2.66, 12.7, .183, 112, "carta", 15.0), seriesA: R(7.07, 37.0, .153, 134, "carta", 45.7), ownA: .375 },
  energy: { label: "Climate / energy", seed: R(5.0, 17.9, .206, 48, "carta", 24.1), seriesA: R(16.05, 55.8, .206, 35, "carta", 75.2), ownA: .305 },
  ai: { label: "AI (applied)", seed: R(4.5, 20.0, null, null, "carta_ai_seed"), seriesA: R(8.9, null, null, null, "carta_spm", 65.0), seedToA: 1.9, s2aSrc: "carta_time_ai" },
}
const EU: Record<string, Row> = {
  all: { label: "All industries", seed: R(1.6, 5.0, null, null, "pb_eu_q3"), seriesA: R(13.9, 35.4, null, null, "pb_eu_q3"), seedToA: 1.5, s2aSrc: "pb_eu_q1",
    note: "PitchBook groups pre-seed with seed and Series A with B, so the Series A figures run high." },
  ai: { label: "AI", seed: R(null, 5.6, null, null, "pb_eu_q3"), seriesA: R(null, 40.8, null, null, "pb_eu_q3") },
  saas: { label: "SaaS / B2B software", seed: R(null, 5.1, null, null, "pb_eu_q3"), seriesA: R(null, 37.2, null, null, "pb_eu_q3") },
  fintech: { label: "Fintech", seed: R(null, 7.7, null, null, "pb_eu_q3"), seriesA: R(null, 56.8, null, null, "pb_eu_q3") },
  life: { label: "Life sciences", seed: R(null, 4.9, null, null, "pb_eu_q3"), seriesA: R(null, 33.9, null, null, "pb_eu_q3") },
  energy: { label: "Cleantech", seed: R(null, 5.1, null, null, "pb_eu_q3"), seriesA: R(null, 27.7, null, null, "pb_eu_q3") },
}

/** What the founder picks → which rows answer it. `proxy` explains any stand-in. */
export const INDUSTRIES: { id: string; label: string; us: string; eu: string; usProxy?: string; euProxy?: string }[] = [
  { id: "all", label: "All industries", us: "all", eu: "all" },
  { id: "saas", label: "SaaS / B2B software", us: "saas", eu: "saas" },
  { id: "fintech", label: "Fintech", us: "fintech", eu: "fintech" },
  { id: "ai", label: "AI (applied)", us: "ai", eu: "ai" },
  { id: "biotech", label: "Biotech", us: "biotech", eu: "life", euProxy: "Europe has one life-sciences figure for biotech, healthtech and medical devices." },
  { id: "healthtech", label: "Healthtech", us: "healthtech", eu: "life", euProxy: "Europe has one life-sciences figure for biotech, healthtech and medical devices." },
  { id: "medical_devices", label: "Medical devices", us: "medical_devices", eu: "life", euProxy: "Europe has one life-sciences figure for biotech, healthtech and medical devices." },
  { id: "hardware", label: "Hardware / deeptech", us: "hardware", eu: "all", euProxy: "No European hardware cut is published, so this shows all industries." },
  { id: "energy", label: "Climate / energy", us: "energy", eu: "energy" },
  { id: "consumer", label: "Consumer / marketplace", us: "consumer", eu: "all", euProxy: "No European consumer cut is published, so this shows all industries." },
  { id: "ecommerce", label: "E-commerce / D2C", us: "consumer", eu: "all", usProxy: "No e-commerce cut is published; Carta's consumer figures stand in.", euProxy: "No European e-commerce cut is published, so this shows all industries." },
  { id: "edtech", label: "Edtech", us: "consumer", eu: "all", usProxy: "No edtech round medians are published; Carta's consumer figures stand in. Carta puts edtech seed dilution at 15–17% (2024).", euProxy: "No European edtech cut is published, so this shows all industries." },
  { id: "gaming", label: "Gaming / media", us: "consumer", eu: "all", usProxy: "No gaming cut in Carta's explorer; consumer figures stand in.", euProxy: "No European gaming cut is published, so this shows all industries." },
]

export type Metric = { key: "round" | "pre" | "post" | "dilution" | "founders"; label: string; you: number; median: number; basis: string; src: string; n?: number | null; kind: "money" | "pct" }
export type Bench = { region: BRegion; currency: "USD" | "EUR"; industry: string; stage: Stage; metrics: Metric[]; notes: string[]; context: { label: string; value: string; src: string }[]; nextRound?: { label: string; round: number | null; pre: number | null; src: string } }

/** ECB reference rates, units per 1 EUR, 4 Nov 2026. AED via the fixed USD peg (3.6725). UAH isn't published by the ECB. */
export const PER_EUR: Record<string, number> = {
  EUR: 1, USD: 1.1267, GBP: 0.8346, CHF: 0.9188, SEK: 10.9718, PLN: 4.399, CAD: 1.5701, AUD: 1.6061, SGD: 1.4398,
  HKD: 8.8399, INR: 106.6318, JPY: 178.3, CNY: 7.5177, AED: 1.1267 * 3.6725,
}

export function convert(x: number, from: string, to: string): number | null {
  const a = PER_EUR[from], b = PER_EUR[to]
  if (!a || !b) return null
  return x / a * b
}

type You = { raise: number; pre: number; post: number; dilution: number; founderPct: number }

export function benchmark(market: "uk" | "eu" | "us", industryId: string, stage: Stage, you: You, ccy: string): Bench {
  const region: BRegion = market === "us" ? "us" : "eu"
  const currency = region === "us" ? "USD" : "EUR"
  const ind = INDUSTRIES.find(i => i.id === industryId) ?? INDUSTRIES[0]
  const table = region === "us" ? US : EU
  const row = table[region === "us" ? ind.us : ind.eu]
  const all = table.all
  const usRow = US[ind.us]
  const fx = (x: number) => convert(x, ccy, currency)
  const notes: string[] = []
  const proxy = region === "us" ? ind.usProxy : ind.euProxy
  if (proxy) notes.push(proxy)
  if (row.note) notes.push(row.note)
  if (market === "uk") notes.push("UK founders are compared with European figures. Beauhurst's UK seed median pre-money is £2,040,000, but it includes angel and crowdfunding rounds, so treat it as a floor.")
  const regionLabel = region === "us" ? "US" : "Europe"
  const metrics: Metric[] = []
  const add = (m: Omit<Metric, "you"> & { you: number | null }) => { if (m.you != null && isFinite(m.you) && m.median) metrics.push(m as Metric) }

  if (stage === "preseed") {
    if (region === "us") {
      const cap = you.raise <= 1e6 ? 10e6 : 15e6
      add({ key: "post", label: "Post-money valuation vs typical SAFE cap", you: fx(you.post), median: cap, basis: `All industries, US, raises of ${you.raise <= 1e6 ? "$250k–$1M" : "$1M–$2.5M"}`, src: "carta_preseed", kind: "money" })
    } else {
      add({ key: "round", label: "Round size", you: fx(you.raise), median: 0.7e6, basis: "All industries, Europe", src: "pb_eu_q1", kind: "money" })
      add({ key: "pre", label: "Pre-money valuation", you: fx(you.pre), median: 2.4e6, basis: "All industries, Europe", src: "pb_eu_q1", kind: "money" })
    }
    notes.push("Nobody publishes pre-seed figures by industry, so pre-seed is compared with all startups.")
  } else {
    const s = stage === "seed" ? row.seed : row.seriesA
    const sAll = stage === "seed" ? all.seed : all.seriesA
    const sUs = stage === "seed" ? usRow.seed : usRow.seriesA
    const pick = (k: "round" | "pre") => s[k] != null ? { v: s[k]!, basis: `${row.label}, ${regionLabel}`, src: s.src, n: s.n } : sAll[k] != null ? { v: sAll[k]!, basis: `All industries, ${regionLabel} (no ${ind.label} figure)`, src: sAll.src, n: sAll.n } : null
    const r = pick("round"), p = pick("pre")
    if (r) add({ key: "round", label: "Round size", you: fx(you.raise), median: r.v, basis: r.basis, src: r.src, n: r.n, kind: "money" })
    if (p) add({ key: "pre", label: "Pre-money valuation", you: fx(you.pre), median: p.v, basis: p.basis, src: p.src, n: p.n, kind: "money" })
    if (region === "us" && !p && s.post) add({ key: "post", label: "Post-money valuation", you: fx(you.post), median: s.post, basis: `${row.label}, US`, src: s.src, kind: "money" })
    // dilution: same industry, else US same industry, else US all
    const d = s.dilution != null ? { v: s.dilution, basis: `${row.label}, ${regionLabel}`, src: s.src, n: s.n }
      : sUs.dilution != null ? { v: sUs.dilution, basis: `${usRow.label}, US (no ${regionLabel === "US" ? "" : "European "}median published)`, src: sUs.src, n: sUs.n }
      : { v: (stage === "seed" ? US.all.seed : US.all.seriesA).dilution!, basis: "All industries, US", src: "carta", n: null }
    if (ind.id === "edtech" && stage === "seed" && region === "us") { d.v = 0.17; d.basis = "Edtech, US (Carta 2024; one page says 15%)"; d.src = "carta_edtech"; d.n = null }
    add({ key: "dilution", label: "Share sold to new investors", you: you.dilution, median: d.v, basis: d.basis, src: d.src, n: d.n, kind: "pct" })
    add({ key: "founders", label: "Founders' stake after the round", you: you.founderPct, median: stage === "seed" ? 0.56 : (usRow.ownA ?? 0.356),
      basis: stage === "seed" ? "Founding teams after seed, US" : usRow.ownA ? `${usRow.ownA === .305 ? "Physical" : "Digital"} industries after Series A, US` : "All founding teams after Series A, US",
      src: stage === "seed" ? "carta_own_seed" : "carta_own", kind: "pct" })
    const small = metrics.find(x => x.n != null && x.n < 50)
    if (small) notes.push(`Small sample: only ${small.n} rounds behind the ${ind.label} median, so it can swing a lot quarter to quarter.`)
  }

  const context: Bench["context"] = []
  const s2a = row.seedToA ?? (region === "us" ? US.all.seedToA : EU.all.seedToA)
  const s2aSrc = row.seedToA ? row.s2aSrc! : (region === "us" ? US.all.s2aSrc! : EU.all.s2aSrc!)
  context.push({ label: `Median time from seed to the next round${row.seedToA ? "" : " (all industries)"}`, value: `${s2a} years`, src: s2aSrc })

  let nextRound: Bench["nextRound"]
  if (stage !== "seriesA") {
    const nx = stage === "preseed" ? row.seed : row.seriesA
    const nxAll = stage === "preseed" ? all.seed : all.seriesA
    const fellBack = (region === "us" ? ind.us : ind.eu) === "all" || (nx.round == null && nx.pre == null)
    nextRound = { label: `${fellBack ? "All industries" : ind.label} ${stage === "preseed" ? "seed" : "Series A"}, ${regionLabel}${!fellBack && nx.round == null && nxAll.round != null ? " (round size: all industries)" : ""}`, round: nx.round ?? nxAll.round, pre: nx.pre ?? nxAll.pre, src: nx.src || nxAll.src }
  }
  if (convert(1, ccy, currency) == null) notes.unshift(`The ECB doesn't publish a ${ccy} rate, so amounts can't be compared. Only percentages are shown.`)
  else if (ccy !== currency) notes.push(`Your amounts are converted to ${currency} at the ECB reference rate of 4 Nov 2026 to compare.`)
  return { region, currency, industry: ind.label, stage, metrics, notes, context, nextRound }
}

/** Plain-English position against the median. */
export function position(you: number, median: number, kind: "money" | "pct") {
  if (kind === "pct") {
    const d = (you - median) * 100
    if (Math.abs(d) < 3) return { tone: "mid", text: "In line" }
    return d > 0 ? { tone: "high", text: `${d.toFixed(0)} pts above` } : { tone: "low", text: `${(-d).toFixed(0)} pts below` }
  }
  const r = you / median
  if (r >= 0.9 && r <= 1.1) return { tone: "mid", text: "In line" }
  return r > 1 ? { tone: "high", text: `${r.toFixed(1)}× the median` } : { tone: "low", text: `${Math.round(r * 100)}% of the median` }
}

/** The raw round tables, for the data desk: every published median by industry, seed and Series A. */
export const ROUNDS: Record<BRegion, Record<string, Row>> = { us: US, eu: EU }
export type RoundRow = Row
