// Dated promises that fall out of the base case: when revenue must start, when to check growth, when to raise.
// Pure functions of the model, so the forecast screen, the one-pager and exports all list the same promises.
import { money, pct } from "./format"
import type { Model } from "./model"

export type Commitment = { id: string; month: number; what: string; orElse: string; tone: "blue" | "mint" | "warn" | "bad" }

/** Month n from now → "Feb 2027". */
export const monthLabel = (n: number, from = new Date()) => {
  const d = new Date(from.getFullYear(), from.getMonth() + Math.max(0, Math.round(n)), 1)
  return d.toLocaleDateString("en-GB", { month: "short", year: "numeric" })
}

/** Dated, specific promises that fall out of the base case. The founder accepts the ones they'll be held to. */
export function commitments(m: Model): Commitment[] {
  const s = m.sym, b = m.base, fx = m.fx, out: Commitment[] = []
  const row = (n: number) => b.rows[Math.max(0, Math.min(b.rows.length - 1, Math.round(n) - 1))]
  const cutLine = fx.needed && fx.cut != null && fx.cut < 0.9 ? `cut costs ${pct(fx.cut, 0)} that month` : "cut spend to essentials that month"
  if (m.revStart > 0) out.push({ id: "first-revenue", month: m.revStart, tone: "blue", what: `First paying users: ${money(m.revStartMrr, s)} a month`, orElse: `delay hiring and ${cutLine}` })
  // mid-way growth check between now (or first revenue) and the raise-by / milestone month
  const goal = isFinite(m.raiseBy) && !m.alive ? m.raiseBy : isFinite(b.targetHit) ? b.targetHit : NaN
  if (isFinite(goal) && goal - Math.max(1, m.revStart) >= 4) {
    const mid = Math.round((Math.max(1, m.revStart) + goal) / 2)
    const r = row(mid)
    if (r && r.mrr > 0) out.push({ id: "growth-check", month: mid, tone: "blue", what: `Revenue at ${money(r.mrr, s)} a month (that's ${pct(m.g, 0)} growth a month on plan)`, orElse: "if you're below it for 2 months running, cut spend early rather than late" })
  }
  if (!m.alive && isFinite(m.raiseBy) && m.raiseBy > 0) {
    const r = row(m.raiseBy)
    const hit = isFinite(b.targetHit) && b.targetHit <= m.raiseBy
    out.push({ id: "start-raise", month: m.raiseBy, tone: "mint", what: hit ? `Start the raise with ${money(m.target, s)} MRR in hand` : `Start the raise with ${money(r?.mrr ?? 0, s)} MRR, milestone or not`, orElse: hit ? "run a tight 6–8 week process with a shortlist of leads" : "line up a bridge from existing investors before you start, so you aren't negotiating on empty" })
  }
  if (m.alive && isFinite(b.breakeven)) out.push({ id: "breakeven", month: b.breakeven, tone: "mint", what: `Break-even: revenue covers costs`, orElse: "if it slips past this month, treat the next raise as necessary, not optional" })
  if (!m.alive && isFinite(b.cashOut)) {
    const W = Math.max(1, m.window)
    const sign = W > 3 ? b.cashOut - 3 : b.cashOut - 1
    if (sign > m.raiseBy) out.push({ id: "danger", month: sign, tone: "bad", what: W > 3 ? `Term sheet signed, with 3 months of cash still in the bank (${W - 3} months into the ${W}-month close)` : `Term sheet signed before the cash runs out (the close window is only ${W} month${W === 1 ? "" : "s"})`, orElse: "cut to essentials and ask existing investors for a bridge; terms get worse from here" })
  }
  return out.sort((a, c) => a.month - c.month)
}
