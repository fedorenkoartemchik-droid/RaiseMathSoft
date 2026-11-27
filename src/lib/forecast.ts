// Monthly cash forecast. Deterministic, no AI.
// Costs and revenue are modelled separately, so growing revenue actually cuts the burn.

export type Plan = {
  cash: number              // cash in the bank before the raise
  raise: number             // new money, lands in month 0
  costs: number             // monthly operating costs now (people, tools, marketing), excluding cost of sales
  costGrowth: number        // monthly cost growth as a fraction (0.02 = 2%/month)
  mrr: number               // monthly revenue today
  growth: number            // monthly revenue growth as a fraction
  margin: number            // gross margin as a fraction
  revStart?: number         // month revenue starts (0 = already earning)
  revStartMrr?: number      // monthly revenue in the first paid month, when revStart > 0
  target: number            // monthly revenue needed for the next round
  window: number            // months it takes to close the next round
  horizon?: number          // months to simulate (default 48)
  costAt?: (m: number) => number // optional spend plan: monthly costs in month m+1; replaces costs × growth when set
  loanFlow?: number[]       // optional debt cash (in +, interest and repayments −) by month index, e.g. an ENISA loan
}
export type Row = { month: number; mrr: number; costs: number; gross: number; net: number; loan: number; cash: number } // net = operating; loan = debt cash, kept apart so break-even stays an operating test
export type Run = { rows: Row[]; cashOut: number; breakeven: number; targetHit: number; trough: { month: number; cash: number }; defaultAlive: boolean; raiseBy: number }
export type Scenario = Run & { label: string; growthX: number; costX: number; note: string }
export type Stage = { key: string; label: string; from: number; to: number; tone: string; what: string; action: string }
export type Fixes = { needed: boolean; base: Run; goal: "milestone" | "alive"; cut: number | null; more: number | null; faster: number | null; reachable: number }
export type Sizing = { ok: false; probe: Run } | { ok: true; probe?: undefined; hit: number; fundMonths: number; burnTotal: number; revenueTotal: number; need: number; buffer: number; bufferPct: number; raise: number }
export const SCENARIOS: Record<"bear" | "base" | "bull", { label: string; growthX: number; costX: number; note: string }> = {
  bear: { label: "Bear", growthX: 0.5, costX: 1.1, note: "Growth at half your rate, costs 10% higher" },
  base: { label: "Base", growthX: 1, costX: 1, note: "Your numbers as entered" },
  bull: { label: "Bull", growthX: 1.3, costX: 1, note: "Growth 30% faster than your rate" },
}

/** Simulate one path. Returns month-by-month rows and the key moments. */
export function simulate(plan: Plan, growthX = 1, costX = 1): Run {
  const H = plan.horizon ?? 48
  const g = plan.growth * growthX
  const start = plan.revStart ?? 0
  let cash = plan.cash + plan.raise
  const rows: Row[] = []
  let cashOut = Infinity, targetHit = Infinity, trough = { month: 0, cash }
  let lastLoss = 0 // last month (1-based) with negative net; 0 = never
  for (let m = 0; m < H; m++) {
    let mrr
    if (start > 0) mrr = m < start ? 0 : (plan.revStartMrr ?? plan.mrr) * Math.pow(1 + g, m - start)
    else mrr = plan.mrr * Math.pow(1 + g, m)
    const costs = (plan.costAt ? plan.costAt(m) : plan.costs * Math.pow(1 + plan.costGrowth, m)) * costX
    const gross = mrr * plan.margin
    const net = gross - costs // negative = burning
    const loan = plan.loanFlow?.[m] ?? 0
    cash += net + loan
    rows.push({ month: m + 1, mrr, costs, gross, net, loan, cash })
    if (cash < trough.cash) trough = { month: m + 1, cash }
    if (cashOut === Infinity && cash < 0) cashOut = m + 1
    if (net < 0) lastLoss = m + 1
    if (targetHit === Infinity && plan.target > 0 && mrr >= plan.target) targetHit = m + 1
  }
  // Break-even only counts once revenue covers costs for the rest of the forecast. A profitable month followed by
  // burn again (a planned hire, costs outgrowing revenue) is not break-even, or "default alive" would be claimed for
  // a plan that runs out of cash. Sustained within the horizon only: beyond it, the plan is not modelled.
  const beIdx = rows.findIndex((r, i) => i >= lastLoss && r.mrr > 0)
  const breakeven = beIdx < 0 ? Infinity : beIdx + 1
  // Default alive (Paul Graham): reach breakeven before the money runs out, on current trajectory.
  const defaultAlive = breakeven < cashOut
  const raiseBy = isFinite(cashOut) ? Math.max(0, cashOut - plan.window) : Infinity
  return { rows, cashOut, breakeven, targetHit, trough, defaultAlive, raiseBy }
}

export function scenarios(plan: Plan): Record<"bear" | "base" | "bull", Scenario> {
  const out = {} as Record<"bear" | "base" | "bull", Scenario>
  for (const k of ["bear", "base", "bull"] as const) { const s = SCENARIOS[k]; out[k] = { ...s, ...simulate(plan, s.growthX, s.costX) } }
  return out
}

/** The same plan with every cost (today's and any planned line) multiplied by f. */
export function scaleCosts(plan: Plan, f: number): Plan {
  const at = plan.costAt
  return { ...plan, costs: plan.costs * f, costAt: at ? (m: number) => at(m) * f : undefined }
}

/** Goals a fix can aim at. */
const milestoneOk = (r: Run) => isFinite(r.targetHit) && r.targetHit <= r.raiseBy   // milestone lands before you'd have to start raising
const aliveOk = (r: Run) => r.defaultAlive                                          // revenue covers costs before the cash runs out
export const onTime = (r: Run) => aliveOk(r) || milestoneOk(r)

function bisect(lo: number, hi: number, ok: (v: number) => boolean, steps = 40): number | null {
  if (!ok(hi)) return null
  for (let i = 0; i < steps; i++) { const mid = (lo + hi) / 2; ok(mid) ? (hi = mid) : (lo = mid) }
  return hi
}

/**
 * Concrete fixes when the base case is in trouble. Each fix is the smallest change that reaches the goal:
 * the milestone before the raise deadline when there is a milestone, otherwise default alive.
 * `goal` says which one the fixes were solved for, so the copy can say so. Fixes under 1% are dropped as noise.
 */
export function fixes(plan: Plan): Fixes {
  const base = simulate(plan)
  if (onTime(base)) return { needed: false, base, goal: milestoneOk(base) ? "milestone" : "alive", cut: null, more: null, faster: null, reachable: 0 }
  const goal: "milestone" | "alive" = plan.target > 0 ? "milestone" : "alive"
  const ok = goal === "milestone" ? milestoneOk : aliveOk
  const tiny = (v: number | null, scale: number) => v != null && Math.abs(v) < scale ? null : v
  // 1. cut costs by x%
  const cut = tiny(bisect(0, 0.9, x => ok(simulate(scaleCosts(plan, 1 - x)))), 0.01)
  // 2. raise more
  const more = tiny(bisect(0, plan.raise * 10 + 5e6, x => ok(simulate({ ...plan, raise: plan.raise + x }))), Math.max(1000, plan.raise * 0.01))
  // 3. grow faster
  const fasterRaw = bisect(plan.growth, plan.growth + 0.5, x => ok(simulate({ ...plan, growth: x })))
  const faster = fasterRaw != null && fasterRaw - plan.growth < 0.001 ? null : fasterRaw
  // 4. nearer milestone: the revenue you'd actually reach by the raise deadline
  const reachable = isFinite(base.raiseBy) && base.raiseBy > 0 ? (base.rows[Math.max(0, Math.floor(base.raiseBy) - 1)]?.mrr ?? 0) : 0
  return { needed: true, base, goal, cut, more, faster, reachable }
}

/** Smallest extra raise that gives `months` of runway (or makes the company default alive). */
export function raiseForRunway(plan: Plan, months = 24): number | null {
  const ok = (r: Run) => r.defaultAlive || r.cashOut > months
  if (ok(simulate(plan))) return 0
  const x = bisect(0, plan.raise * 10 + 5e6, v => ok(simulate({ ...plan, raise: plan.raise + v })))
  return x == null ? null : x
}

/**
 * Stages of the financial cycle for the timeline, from one simulated path. Contiguous: each stage starts where the
 * previous one ends. Each stage: { key, label, from, to, tone, what, action }
 */
export function stages(plan: Plan, r: Run): Stage[] {
  const out: Stage[] = []
  const H = plan.horizon ?? 48
  const end = isFinite(r.cashOut) ? r.cashOut : H
  const start = plan.revStart ?? 0
  const hit = isFinite(r.targetHit) ? r.targetHit : null
  let t = 0
  if (start > 0) {
    out.push({ key: "build", label: "Build", from: 0, to: Math.min(start, end), tone: "violet",
      what: "No revenue yet. Every month is paid from the raise.",
      action: "Keep costs flat and prove usage (retention, referrals) so the paid launch has an audience." })
    t = Math.min(start, end)
  }
  if (r.defaultAlive && isFinite(r.breakeven)) {
    const be = Math.max(t, Math.min(r.breakeven, H))
    if (be > t) out.push({ key: "traction", label: "Traction", from: t, to: be, tone: "blue",
      what: hit && hit < be ? `Revenue grows towards break-even; the milestone lands in month ${hit}.` : "Revenue is growing towards break-even.",
      action: "Track monthly growth against the rate the plan needs. If you fall behind for 2–3 months, cut spend early, not late." })
    out.push({ key: "alive", label: "Default alive", from: be, to: H, tone: "mint",
      what: `Revenue covers costs from month ${r.breakeven}.${hit && hit >= be ? ` The milestone lands in month ${hit}.` : ""} You can raise by choice, not by necessity.`,
      action: "Raise only if the money speeds up a proven channel. Otherwise keep the leverage." })
    return out.filter(s => s.to > s.from)
  }
  if (isFinite(r.cashOut)) {
    const rb = Math.max(t, Math.min(r.raiseBy, end))
    const W = plan.window ?? 6
    const danger = W > 3 ? Math.max(rb, end - 3) : end  // with a close window of 3 months or less the whole window is the danger zone
    if (rb > t) out.push({ key: "traction", label: "Traction", from: t, to: rb, tone: "blue",
      what: hit && hit <= rb ? `Revenue grows to the milestone, which lands in month ${hit}.` : "Revenue is growing towards the milestone investors will want to see.",
      action: "Track monthly growth against the rate the plan needs. If you fall behind for 2–3 months, cut spend early, not late." })
    if (danger > rb) out.push({ key: "raise", label: "Raise window", from: rb, to: danger, tone: "mint",
      what: (hit && hit <= r.raiseBy ? "Milestone hit. Raise now, while you still have months of cash." : "You must be raising by now, milestone or not.") + ` The close window is ${W} months; the last 3 of them are the danger zone.`,
      action: hit && hit <= r.raiseBy ? "Run a tight 6–8 week process with your shortlist of leads." : "Line up a bridge from existing investors before you start, so you aren't negotiating on empty." })
    if (end > danger) out.push({ key: "danger", label: "Danger zone", from: danger, to: end, tone: "bad",
      what: W > 3 ? "Under 3 months of cash. Investors can tell, and terms get worse." : `Only ${W} month${W === 1 ? "" : "s"} to close before the cash runs out. Investors can tell, and terms get worse.`,
      action: "Cut to essentials, ask existing investors for a bridge, or look for revenue-based or grant funding." })
  }
  return out.filter(s => s.to > s.from)
}

/**
 * How much to raise, working backwards from the milestone:
 * months to reach the target at the current growth rate, plus the months it takes to close the next round,
 * funded so cash never dips below zero, plus a buffer.
 */
export function sizeRaise(plan: Plan, bufferPct = 0.2): Sizing {
  const probe = simulate({ ...plan, raise: 1e12, horizon: 72 })
  const hit = probe.targetHit
  if (!isFinite(hit) || hit + plan.window > 72) return { ok: false, probe }
  const fundMonths = hit + plan.window
  let cum = plan.cash, minCum = plan.cash, burnTotal = 0, revenueTotal = 0
  for (const r of probe.rows.slice(0, fundMonths)) {
    cum += r.net + r.loan
    minCum = Math.min(minCum, cum)
    if (r.net < 0) burnTotal += -r.net
    revenueTotal += r.mrr
  }
  const need = Math.max(0, -minCum)
  const buffer = need * bufferPct
  const raise = Math.ceil((need + buffer) / 10000) * 10000
  return { ok: true, hit, fundMonths, burnTotal, revenueTotal, need, buffer, bufferPct, raise }
}
