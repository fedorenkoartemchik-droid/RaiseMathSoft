// Bob's quick answers. Every figure comes from the forecast engine; nothing here is written by an AI.
// Free-form questions go to Claude (when the page runs in Claude) with the same engine as tools.
import { money, pct } from "@/lib/format"
import { simulate, scaleCosts } from "@/lib/forecast"
import { cutPatch, type Inputs, type Model } from "@/lib/model"
import { findCases } from "@/lib/case-search"

export type BobAnswer = { checks: string[]; text: string; act?: { label: string; patch?: Partial<Inputs>; tab?: string } }
export type QuickQ = { id: string; label: string }

export const QUICK: QuickQ[] = [
  { id: "last", label: "How long does the money last?" },
  { id: "raise", label: "How much should I raise?" },
  { id: "cut", label: "What do I cut first?" },
  { id: "money", label: "How do similar startups make money?" },
  { id: "lead", label: "Who leads this round?" },
  { id: "keep", label: "How much do I keep?" },
]

function bisect(lo: number, hi: number, ok: (v: number) => boolean) {
  if (!ok(hi)) return null
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; ok(mid) ? (hi = mid) : (lo = mid) }
  return hi
}

export function answer(id: string, m: Model, x: Inputs, industry: string): BobAnswer {
  const s = m.sym, b = m.base
  switch (id) {
    case "last":
      return m.alive
        ? { checks: ["your forecast"], text: `It doesn't run out. Revenue covers costs from month ${b.breakeven}; the lowest point is ${money(b.trough.cash, s)} in month ${b.trough.month}.`, act: { label: "See the forecast", tab: "forecast" } }
        : { checks: ["your forecast", "bear case"], text: `${m.runway} months. Start raising by month ${m.raiseBy}, because closing takes about ${m.window}.${isFinite(m.sc.bear.cashOut) ? ` If growth halves: ${m.sc.bear.cashOut - 1} months.` : ""}`, act: { label: "See the forecast", tab: "forecast" } }
    case "raise": {
      const z = m.sizing
      if (!z.ok) return { checks: ["your forecast"], text: m.target <= 0 ? "Set the monthly revenue your next round needs first. Without a milestone there's nothing to size the raise against." : `At ${pct(m.g, 0)} growth a month you never reach ${money(m.target, s)} a month, so no raise size fixes it. Change growth or the milestone first.`, act: { label: "Open the numbers", tab: "numbers" } }
      const same = Math.abs(z.raise - x.raise) < 1000
      return { checks: ["your forecast", `milestone + ${x.window} months to close`, `${x.buffer}% buffer`], text: same ? `You're already raising the right amount: ${money(z.raise, s)} reaches ${money(m.target, s)} a month in month ${z.hit} and covers the close.` : `${money(z.raise, s)}. That reaches ${money(m.target, s)} a month in month ${z.hit}, leaves ${x.window} months to close the next round, and adds a ${x.buffer}% buffer. You're raising ${money(x.raise, s)} now.`, act: same ? undefined : { label: `Use ${money(z.raise, s)}`, patch: { raise: z.raise } } }
    }
    case "cut": {
      if (m.alive || m.runway >= 24) return { checks: ["your forecast"], text: `Nothing yet: you have ${m.alive ? "a plan that never runs out" : `${m.runway} months`}. Cut only if growth falls behind plan for two months running.` }
      const f = bisect(0, 0.9, c => { const r = simulate(scaleCosts(m.plan, 1 - c)); return r.defaultAlive || r.cashOut - 1 >= 24 })
      if (f == null) return { checks: ["your forecast"], text: "Cutting alone won't reach 24 months. You need to raise more or grow faster.", act: { label: "Ask: how much should I raise?" } }
      return { checks: ["your forecast", "24-month target"], text: `Cut monthly costs by ${Math.ceil(f * 100)}%, to about ${money(m.costs * (1 - f), s)}, for 24 months of runway. Start with spend that doesn't move users or revenue.`, act: { label: "Apply the cut", patch: cutPatch(x, 1 - Math.ceil(f * 100) / 100) } }
    }
    case "money": {
      const cs = findCases(`${m.name} ${m.blurb}`, industry, 3)
      return { checks: ["case library", `${cs.length} similar companies`], text: cs.map(c => `${c.company}: ${c.models.join(", ")}. ${c.lesson}`).join("\n\n"), act: { label: "Ask Bob for a plan", tab: "bob" } }
    }
    case "lead":
      return m.leadKind === "fund"
        ? { checks: ["round size", "40–60% lead rule"], text: `A fund writing ${money(m.lead.lo, s)}–${money(m.lead.hi, s)}, which is ${pct(m.lead.ownLo)}–${pct(m.lead.ownHi)} of the company. Look for funds whose usual cheque covers that.` }
        : m.leadKind === "crowd" ? { checks: ["round type"], text: "Crowdfunded: no lead. Many small cheques on a platform's standard terms." }
        : m.leadKind === "small" ? { checks: ["round size"], text: `${money(x.raise, s)} is angel-sized. Funds rarely lead rounds under about ${money(150000, s)}; look for angels or a grant.` }
        : { checks: [], text: "You're not raising, so there's no lead to find yet." }
    case "keep":
      return { checks: ["cap table", `${pct(m.poolAfter)} option pool`], text: `You keep ${pct(m.pr.founderPct)}. New investors get ${pct(m.pr.newInvestorPct)}${m.poolAfter > 0 ? ` and the option pool takes ${pct(m.poolAfter)}` : ""}.${m.pr.newInvestorPct > 0.25 ? " That's more than most seed rounds sell." : ""}`, act: { label: "See the cap table", tab: "round" } }
  }
  return { checks: [], text: "Ask me something about the raise." }
}

/** One short hint per screen, only when something matters. */
export function hint(screen: string, m: Model): string | null {
  const s = m.sym, b = m.base
  switch (screen) {
    case "numbers": return m.vd.growth !== "good" && m.target > 0 ? `The milestone ${isFinite(b.targetHit) && b.targetHit <= b.cashOut ? `lands in month ${b.targetHit}, after you'd have to start raising` : "isn't reached before the cash runs out"}. The fix list below has the smallest changes that solve it.` : null
    case "forecast": return m.alive ? `Revenue covers costs from month ${b.breakeven}. Raise to go faster, not to survive.` : `Cash runs out in month ${b.cashOut}. Start raising by month ${m.raiseBy}.`
    case "funds": return m.funds.mode === "plan" ? (m.funds.short ? `The plan needs ${money(m.funds.short, s)} more than you're raising.` : `The raise covers the plan${m.funds.buffer ? ` with ${money(m.funds.buffer, s)} to spare` : ""}.`) : "Investors ask for the lines behind the split. Build the plan to make it hold up."
    case "round": return m.raise > 0 ? `New investors get ${pct(m.pr.newInvestorPct)}. ${m.pr.newInvestorPct > 0.25 ? "That's more than most seed rounds sell." : "That's within the normal range for a seed round."}` : null
    case "pitch": return null
  }
  return null
}
