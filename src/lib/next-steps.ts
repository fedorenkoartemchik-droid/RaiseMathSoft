// "Your next steps" on the dashboard: three or four jobs worked out from the live model, most urgent first.
// Each step names the screen that answers it. Pure function, so it is tested on its own (next-steps.test.ts).
import type { Model } from "@/lib/model"
import { compact, pct } from "@/lib/format"

export type Step = { title: string; why: string; to: string; tone: "bad" | "warn" | "ok" }

export function nextSteps(m: Model): Step[] {
  const s: Step[] = []
  const P = m.sym

  // 1. Does the money last? Runway first: nothing else matters if the company runs out.
  if (m.alive) s.push({ title: "Your plan pays for itself", why: "Revenue covers costs before the cash runs out. Check the bear case still holds.", to: "forecast", tone: "ok" })
  else if (m.vd.runway === "bad") s.push({ title: "Fix the runway", why: `Cash runs out in month ${m.runway}. Raise more, cut costs, or start raising by month ${m.raiseBy}.`, to: "forecast", tone: "bad" })
  else if (!m.onTime) s.push({ title: "The milestone comes too late", why: "You run out of cash before you reach the next round's milestone. See what to change.", to: "numbers", tone: "warn" })
  else s.push({ title: "Your plan holds", why: `${m.runway} months of runway, and you hit the milestone in time. Start raising by month ${m.raiseBy}.`, to: "forecast", tone: "ok" })

  // 2. What the raise buys.
  if (m.raise > 0) {
    if (m.funds.mode !== "plan") s.push({ title: "Plan every penny", why: "Investors ask what the money buys. Swap the rough split for a line-by-line plan.", to: "funds", tone: "warn" })
    else if (m.funds.short) s.push({ title: "The raise doesn't cover the plan", why: `You are ${compact(m.funds.short, P)} short. Raise more or trim the plan.`, to: "funds", tone: "bad" })
    else s.push({ title: "Use of funds is covered", why: "The raise pays for every line of the plan.", to: "funds", tone: "ok" })
  }

  // 3. Public money: an ENISA loan can stand in for some equity (Spain, euros only).
  if (m.region !== "us" && m.ccy === "EUR" && !(m.enisa.amount > 0) && m.raise > 0)
    s.push({ title: "Check an ENISA loan", why: "A Spanish public loan next to the round, €25k–€1.5M with no shares given. See how much equity it saves.", to: "round", tone: "warn" })

  // 4. Dilution, then the pitch.
  if (m.raise > 0 && m.vd.dilution === "bad") s.push({ title: "You sell a lot in this round", why: `New investors get ${pct(m.pr.newInvestorPct)}. Compare it with your industry before you agree.`, to: "compare", tone: "warn" })
  else s.push({ title: "Compare with your industry", why: "Spanish companies of your sector and age, plus European and US round medians.", to: "compare", tone: "ok" })

  s.push({ title: "Make the investor one-pager", why: "One page with every number sourced, plus the Excel with live formulas.", to: "pitch", tone: "ok" })
  return s.slice(0, 4)
}
