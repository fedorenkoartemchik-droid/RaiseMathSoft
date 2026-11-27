// Use of funds: a line-by-line spend plan, and how the raise splits across it.
// When the plan is on, the forecast runs on it (today's spend + each line from its start month),
// so the split, the runway and the milestone all come from the same numbers.

export type Cat = "team" | "product" | "marketing" | "ops"
export type Item = { id: string; what: string; cat: Cat; monthly: number; from: number; to: number } // to = 0: no end

export const CATS: { id: Cat; label: string; color: string }[] = [
  { id: "team", label: "Hires", color: "#3d5afe" },
  { id: "product", label: "Product & tech", color: "#8576ef" },
  { id: "marketing", label: "Marketing & growth", color: "#57d37f" },
  { id: "ops", label: "Operations & legal", color: "#f2a541" },
]
export const TODAY = { label: "Today's spend", color: "#9aa3b8" }
export const BUFFER = { label: "Buffer (left after the plan)", color: "#d9deea" }

let n = 0
export const newId = () => `l${Date.now().toString(36)}${(n++).toString(36)}`

const r100 = (v: number) => Math.max(100, Math.round(v / 100) * 100)

/**
 * Starter lines that roughly reproduce the current cost growth over the first year, so turning the plan on
 * doesn't change the forecast much until the founder edits it. Every line is meant to be renamed.
 */
export function seedItems(costs: number, costGrowthPct: number, generic = false): Item[] {
  let d = costs * (Math.pow(1 + costGrowthPct / 100, 12) - 1)
  if (d < 500) d = Math.max(1500, costs * 0.3)
  const L = generic
    ? ["Marketing budget", "First engineering hire", "Second hire (sales or growth)", "Legal, accounting, insurance"]
    : ["Paid social and campus ambassadors", "Backend developer (freelance)", "Community and venue partnerships lead", "Legal, accounting, insurance"]
  return [
    { id: newId(), what: L[0], cat: "marketing", monthly: r100(d * 0.3), from: 1, to: 0 },
    { id: newId(), what: L[1], cat: "product", monthly: r100(d * 0.4), from: 4, to: 0 },
    { id: newId(), what: L[2], cat: "team", monthly: r100(d * 0.25), from: 9, to: 0 },
    { id: newId(), what: L[3], cat: "ops", monthly: r100(Math.min(400, d * 0.05)), from: 1, to: 0 },
  ]
}

export const active = (i: Item, month: number) => month >= Math.max(1, i.from) && (!i.to || month <= i.to)

/** Monthly costs in month m+1: today's spend plus every line running that month. */
export function costAtFor(today: number, items: Item[]) {
  return (m: number) => today + items.reduce((s, i) => s + (active(i, m + 1) ? Math.max(0, i.monthly) : 0), 0)
}

export type SplitRow = { key: string; label: string; color: string; pct: number; amt: number; spend?: number }
export type Funds = {
  mode: "split" | "plan"
  rows: SplitRow[]                 // what the raise pays for, in % of the raise; sums to 100 when raising
  months?: number                  // months the plan is measured over
  why?: string                     // what those months are
  totalSpend?: number; grossProfit?: number; need?: number; fromRaise?: number; buffer?: number; short?: number
}

/** Whole-number percentages that add up to exactly 100 (largest remainder). */
function to100(v: number[]) {
  const sum = v.reduce((a, b) => a + b, 0)
  if (sum <= 0) return v.map(() => 0)
  const raw = v.map(x => (x / sum) * 100), fl = raw.map(Math.floor)
  let left = 100 - fl.reduce((a, b) => a + b, 0)
  raw.map((x, i) => [x - fl[i], i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { fl[i]++; left-- } })
  return fl
}

export function fundsSplit(x: { raise: number; cash: number; costs: number; s1: number; s2: number; usePlan: boolean; items: Item[] },
  plan: any, base: any, sizing: any, alive: boolean): Funds {
  const raise = Math.max(0, x.raise)
  if (!x.usePlan || !x.items.length) {
    const s1 = x.s1, s2 = Math.min(x.s2, 100 - s1), s3 = 100 - s1 - s2
    return { mode: "split", rows: [
      { key: "product", label: "Product & engineering", color: "#8576ef", pct: s1, amt: raise * s1 / 100 },
      { key: "marketing", label: "Sales & marketing", color: "#57d37f", pct: s2, amt: raise * s2 / 100 },
      { key: "buffer", label: "Operations & buffer", color: "#c3cadb", pct: s3, amt: raise * s3 / 100 },
    ] }
  }
  // months the round has to carry: to the milestone plus the close window when that's reachable, else to the cash-out, else two years
  const H = base.rows.length
  const F = Math.max(1, Math.min(H, sizing?.ok ? sizing.fundMonths : alive ? 24 : isFinite(base.cashOut) ? Math.max(1, base.cashOut - 1) : 24))
  const why = sizing?.ok ? "to the milestone plus the time to close the next round" : alive ? "two years (revenue covers costs before then)" : "until the cash runs out"
  const spend: Record<string, number> = { today: 0, team: 0, product: 0, marketing: 0, ops: 0 }
  let gp = 0, cum = x.cash, minCum = x.cash
  for (let m = 0; m < F; m++) {
    spend.today += Math.max(0, x.costs)
    for (const i of x.items) if (active(i, m + 1)) spend[i.cat] += Math.max(0, i.monthly)
    const row = base.rows[m]; gp += row.gross; cum += row.net; minCum = Math.min(minCum, cum)
  }
  void plan
  const totalSpend = Object.values(spend).reduce((a, b) => a + b, 0)
  const need = Math.max(0, -minCum)                   // what the plan needs on top of today's cash
  const fromRaise = Math.min(raise, need), buffer = Math.max(0, raise - need), short = Math.max(0, need - raise)
  const keys = ["today", ...CATS.map(c => c.id)]
  const amts = keys.map(k => totalSpend > 0 ? spend[k] / totalSpend * fromRaise : 0)
  const pcts = raise > 0 ? to100([...amts, buffer]) : keys.map(() => 0).concat(0)
  const rows: SplitRow[] = keys.map((k, i) => {
    const c = CATS.find(c => c.id === k)
    return { key: k, label: c ? c.label : TODAY.label, color: c ? c.color : TODAY.color, pct: pcts[i], amt: amts[i], spend: spend[k] }
  }).filter(r => (r.spend ?? 0) > 0)
  if (buffer > 0) rows.push({ key: "buffer", label: BUFFER.label, color: BUFFER.color, pct: pcts[keys.length], amt: buffer })
  return { mode: "plan", rows, months: F, why, totalSpend, grossProfit: gp, need, fromRaise, buffer, short }
}
