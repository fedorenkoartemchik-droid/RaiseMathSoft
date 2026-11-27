import { RaiseMaths as E } from "./engine"
import { currency, type Region } from "./format"
import { scenarios, fixes, stages, sizeRaise, raiseForRunway, simulate } from "./forecast"
import { ENISA, enisaMax, enisaProblems, enisaSchedule } from "./enisa"
import { seedItems, fundsSplit, costAtFor, type Item } from "./funds"
import { convert, type Stage } from "./benchmarks"
import { REAL_CASES, type Cite } from "./real-cases"

export type Inputs = {
  name: string; blurb: string
  raise: number; pre: number; cash: number
  mrr: number; growth: number; margin: number
  costs: number; costGrowth: number
  revStart: number; revStartMrr: number
  target: number; window: number; pool: number; buffer: number
  inst: "none" | "asa" | "postSafe"; iamt: number; idisc: number; icap: number
  s1: number; s2: number
  items: Item[]; usePlan: boolean   // spend plan: when on, costs come from today's spend + these lines instead of costs × growth
  loan?: number; loanMonth?: number; ownFunds?: number  // ENISA participative loan (Spain): amount (0 = none), month it lands, own funds before the round
}
export type { Item }

/** The forecast plan for a set of inputs. Shared by the model and the raise sizing so both run on the same costs. */
export function makePlan(x: Inputs) {
  const costAt = x.usePlan && x.items.length ? costAtFor(Math.max(0, x.costs), x.items) : undefined
  return {
    cash: x.cash, raise: x.raise, costs: costAt ? costAt(0) : Math.max(0, x.costs), costGrowth: costAt ? 0 : x.costGrowth / 100, costAt,
    mrr: Math.max(0, x.mrr), growth: x.growth / 100, margin: Math.min(1, Math.max(0, x.margin / 100)),
    revStart: Math.max(0, Math.round(x.revStart)), revStartMrr: Math.max(0, x.revStartMrr),
    target: x.target, window: Math.max(1, x.window), horizon: 48,
    // 120 months of loan cash so it still lines up when the forecast stretches to 120
    loanFlow: (x.loan ?? 0) > 0 ? enisaSchedule(x.loan!, loanMonthOf(x), 120).flows : undefined,
  }
}
const loanMonthOf = (x: Inputs) => Math.max(0, Math.round(x.loanMonth ?? ENISA.defaultMonth))

/** Inputs patch that cuts every cost by (1 − f): today's spend and, with a plan, each line. */
export function cutPatch(x: Inputs, f: number): Partial<Inputs> {
  return x.usePlan && x.items.length
    ? { costs: Math.round(x.costs * f / 100) * 100, items: x.items.map(i => ({ ...i, monthly: Math.round(i.monthly * f / 100) * 100 })) }
    : { costs: Math.round(x.costs * f / 100) * 100 }
}

export type Preset = { inputs: Inputs; industry: string; stage: Stage; region: Region; ccy: string; src?: Partial<Record<keyof Inputs, string>>; derived?: Partial<Record<keyof Inputs, string>>; est?: Partial<Record<keyof Inputs, string>>; crowd?: boolean; cites?: Cite[]; asOf?: string; real?: boolean; group?: string; score?: number }

export const PRESETS: Record<string, Preset> = {
  blckout: {
    industry: "consumer", stage: "preseed", region: "eu", ccy: "EUR",
    inputs: {
      name: "BLCKOUT", blurb: "Your startup. Social night-out app, free for the first 9 months, then a paid layer. Every money figure is still an assumption: replace it with your real one, or drop the deck in above.",
      raise: 250000, pre: 1750000, cash: 5000,
      mrr: 0, growth: 15, margin: 70, costs: 9000, costGrowth: 4,
      revStart: 9, revStartMrr: 1500,
      target: 40000, window: 6, pool: 10, buffer: 20, inst: "none", iamt: 100000, idisc: 20, icap: 0, s1: 50, s2: 35,
      items: seedItems(9000, 4), usePlan: false,
    },
  },
  ...Object.fromEntries(Object.entries(REAL_CASES).map(([k, c]) => [k, { inputs: c.inputs, industry: c.industry, stage: c.stage, region: c.region, ccy: c.ccy, src: c.src, derived: c.derived, est: c.est, crowd: c.crowd, cites: c.cites, asOf: c.asOf, real: true, group: c.group, score: c.score }])),
}

/** Every money amount in Inputs; percentages, months and counts stay as they are. */
const MONEY_KEYS = ["raise", "pre", "cash", "mrr", "costs", "revStartMrr", "target", "iamt", "icap", "loan", "ownFunds"] as const

/** The same company in another currency, at the ECB reference rate (see PER_EUR). null when either side has no rate. */
export function convertInputs(x: Inputs, from: string, to: string): Inputs | null {
  if (from === to) return x
  const r = convert(1, from, to)
  if (r == null) return null
  const fx = (v: number) => Math.round(v * r)
  const out: Inputs = { ...x, items: x.items.map(i => ({ ...i, monthly: fx(i.monthly) })) }
  for (const k of MONEY_KEYS) { const v = x[k]; if (typeof v === "number") out[k] = fx(v) }
  return out
}

export type V = "good" | "warn" | "bad"

/** The whole model for a set of inputs. Pure, so tests can call it without React. */
export function buildModel(x: Inputs, region: Region, ccy: string, crowd = false) {
  {
    const g = x.growth / 100
    const s1 = x.s1, s2 = Math.min(x.s2, 100 - s1), s3 = 100 - s1 - s2
    // 48 months is enough for almost everyone; if the cash outlasts it without break-even, look further so runway is a real number
    let plan = makePlan(x)
    let sc = scenarios(plan)
    if (!sc.base.defaultAlive && !isFinite(sc.base.cashOut)) { plan = { ...plan, horizon: 120 }; sc = scenarios(plan) }
    const sizing = sizeRaise(plan, Math.max(0, x.buffer) / 100)
    const base = sc.base
    const fx = fixes(plan)
    const st = stages(plan, base)
    const alive: boolean = base.defaultAlive
    const runway = isFinite(base.cashOut) ? base.cashOut - 1 : Infinity
    const raiseBy: number = base.raiseBy
    const onTime = alive || (isFinite(base.targetHit) && base.targetHit <= raiseBy)

    // growth needed to reach the target by the raise deadline
    let req = NaN
    if (isFinite(raiseBy)) {
      const start = plan.revStart, m0 = start > 0 ? plan.revStartMrr : plan.mrr
      const n = raiseBy - 1 - start
      req = n > 0 && m0 > 0 ? Math.pow(x.target / m0, 1 / n) - 1 : Infinity
    }

    // the pool top-up happens in the round, so with no new money there is no round and no new pool
    const poolFor = (raise: number) => (raise > 0 ? x.pool / 100 : 0)
    const instruments: any[] = []
    if (x.inst === "asa") instruments.push({ id: "ASA", label: "ASA investors", kind: "asa", amount: x.iamt, discount: x.idisc / 100, cap: x.icap > 0 ? x.icap : null })
    if (x.inst === "postSafe") instruments.push({ id: "SAFE", label: "SAFE investors", kind: "postSafe", amount: x.iamt, discount: x.idisc / 100, cap: x.icap > 0 ? x.icap : x.pre + x.raise })
    const pr = E.pricedRound({ existing: { founders: 10000000, unissuedPool: 0 }, instruments: instruments as never[], round: { newMoney: x.raise, preMoney: Math.max(x.pre, 1), poolTargetPost: poolFor(x.raise) } }) // pre-money 0 or empty would divide by zero; €1 gives the honest limit (investors take almost everything)
    const poolAfter = (pr as { table: { holder: string; pct: number }[] }).table.find(r => r.holder === "Unissued option pool")?.pct ?? 0
    const post = x.pre + x.raise
    const lead = E.leadCheque({ raise: x.raise, postMoney: post })
    const leadKind: "none" | "crowd" | "small" | "fund" = x.raise <= 0 ? "none" : crowd ? "crowd" : x.raise < 150000 ? "small" : "fund"

    const first = base.rows[0]
    const netBurn = Math.max(0, -first.net)
    const newMRR = plan.revStart > 0 ? 0 : plan.mrr * g
    const burnMultiple = newMRR > 0 ? netBurn / newMRR : Infinity

    const dil = (E.verdicts({ runwayMonths: 24, dilution: pr.newInvestorPct, region: region === "us" ? "us" : "uk", requiredRate: 0, currentRate: 0 }) as { dilution: V }).dilution
    // default alive only counts as safe when the lowest point still leaves a few months of cover
    const troughCover = plan.costs > 0 ? base.trough.cash / plan.costs : Infinity
    const bearBad = !sc.bear.defaultAlive && sc.bear.cashOut <= 12
    const vd: Record<"runway" | "growth" | "dilution", V> = {
      runway: alive ? (troughCover >= 2.5 ? "good" : "warn") : runway >= 24 ? "good" : runway >= 18 ? "warn" : "bad",
      growth: onTime ? "good" : isFinite(base.targetHit) && base.targetHit <= base.cashOut ? "warn" : "bad",
      dilution: dil,
    }
    // one "raise more" number for the whole page: milestone + time to close + buffer when sizing works, else the milestone-only fix
    const runwayExtra = raiseForRunway(plan, 24)
    const raiseMore = sizing.ok && sizing.raise > x.raise ? { total: sizing.raise, why: "milestone, time to close and buffer" }
      : fx.needed && fx.more != null ? { total: Math.ceil((x.raise + fx.more) / 1000) * 1000, why: fx.goal === "milestone" ? "the milestone before you'd raise" : "default alive" } : null
    const funds = fundsSplit(x, plan, base, sizing, alive)

    // ENISA: the same plan with and without the loan, so the card can say what the loan changes
    const loanAmt = Math.max(0, x.loan ?? 0), ownAfter = Math.max(0, x.ownFunds ?? 0) + Math.max(0, x.raise)
    const keepFor = (raise: number) => (E.pricedRound({ existing: { founders: 10000000, unissuedPool: 0 }, instruments: instruments as never[], round: { newMoney: Math.max(0, raise), preMoney: Math.max(x.pre, 1), poolTargetPost: poolFor(raise) } }) as { founderPct: number }).founderPct
    const enisa = (() => {
      const without = { ...plan, loanFlow: undefined }
      const runNo = loanAmt > 0 ? simulate(without) : base
      const sizeNo = loanAmt > 0 ? sizeRaise(without, Math.max(0, x.buffer) / 100) : sizing
      const sch = loanAmt > 0 ? enisaSchedule(loanAmt, loanMonthOf(x), plan.horizon) : null
      // the own-funds rule sets a floor: the round must bring own funds up to the loan, whatever the milestone needs
      const minEquity = Math.max(0, Math.ceil((loanAmt - Math.max(0, x.ownFunds ?? 0)) / 10000) * 10000)
      const equityWith = loanAmt > 0 && sizing.ok ? Math.max(sizing.raise, minEquity) : null
      return {
        amount: loanAmt, month: loanMonthOf(x) + 1, ownAfter, max: enisaMax(ownAfter), problems: loanAmt > 0 ? enisaProblems(loanAmt, ownAfter) : [], sch,
        runwayNo: isFinite(runNo.cashOut) ? runNo.cashOut - 1 : Infinity,
        equityNo: sizeNo.ok ? sizeNo.raise : null, equityWith, minEquity,
        keepNo: sizeNo.ok ? keepFor(sizeNo.raise) : null, keepWith: equityWith != null ? keepFor(equityWith) : null,
      }
    })()
    const cur = currency(ccy)
    // `costs` below is month-1 costs (today's spend plus any plan lines running in month 1), not the typed input.
    // Anything that edits inputs (cutPatch, exports) must use `inputs`, or plan lines get counted twice.
    return { ...x, inputs: x, costs: plan.costs, funds, plan, g, s1, s2, s3, sc, base, fx, st, sizing, alive, runway, raiseBy, onTime, req, pr, poolAfter, post, lead, netBurn, burnMultiple, vd, troughCover, bearBad, raiseMore, runwayExtra, leadKind, enisa,
      region, sym: cur.sym, ccyName: cur.name, ccy: cur.code }
  }
}
export type Model = ReturnType<typeof buildModel>
