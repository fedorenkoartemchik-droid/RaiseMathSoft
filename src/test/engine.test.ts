import { describe, expect, it } from "vitest"
import { simulate, sizeRaise, fixes, scaleCosts, type Plan } from "@/lib/forecast"
import { fundsSplit, seedItems, costAtFor } from "@/lib/funds"
import { makePlan, PRESETS, buildModel, cutPatch } from "@/lib/model"
import { REAL_CASES } from "@/lib/real-cases"
import { answer, QUICK } from "@/lib/bob"

const plan: Plan = { cash: 10000, raise: 100000, costs: 10000, costGrowth: 0, mrr: 0, growth: 0, margin: 1, target: 0, window: 6 }

describe("forecast", () => {
  it("burns flat costs month by month", () => {
    const r = simulate(plan)
    expect(r.rows[0].cash).toBe(100000)          // 110k − 10k
    expect(r.cashOut).toBe(12)                    // 110k lasts 11 full months, goes negative in month 12
    expect(r.raiseBy).toBe(6)
  })
  it("revenue that starts later is zero before it starts", () => {
    const r = simulate({ ...plan, revStart: 3, revStartMrr: 5000, growth: 0.1 })
    expect(r.rows[2].mrr).toBe(0)
    expect(r.rows[3].mrr).toBe(5000)
    expect(r.rows[4].mrr).toBeCloseTo(5500)
  })
  it("default alive when revenue covers costs before cash runs out", () => {
    const r = simulate({ ...plan, mrr: 12000 })
    expect(r.defaultAlive).toBe(true)
    expect(r.breakeven).toBe(1)
  })
  it("a month of profit followed by burn that runs out of cash is not default alive", () => {
    // profitable for 3 months, then a hire from month 4 turns it back into burn and the cash runs out in month 10
    const r = simulate({ ...plan, mrr: 12000, costAt: m => (m < 3 ? 10000 : 30000) })
    expect(r.cashOut).toBe(10)
    expect(r.breakeven).toBe(Infinity)
    expect(r.defaultAlive).toBe(false)
  })
  it("break-even is the month revenue starts covering costs for good, not the first lucky month", () => {
    // profit in months 1–2, a loss in months 3–5, then profit for the rest of the horizon
    const r = simulate({ ...plan, mrr: 12000, costAt: m => (m >= 2 && m <= 4 ? 13000 : 10000) })
    expect(r.cashOut).toBe(Infinity)
    expect(r.breakeven).toBe(6)
    expect(r.defaultAlive).toBe(true)
  })
  it("sizes a raise that keeps cash above zero to milestone + close window", () => {
    const p = { ...plan, mrr: 2000, growth: 0.15, target: 20000 }
    const z = sizeRaise(p, 0.2)
    expect(z.ok).toBe(true)
    if (!z.ok) return
    const run = simulate({ ...p, raise: z.need })
    expect(Math.min(...run.rows.slice(0, z.fundMonths).map(r => r.cash))).toBeGreaterThanOrEqual(-1)
    expect(z.raise).toBeGreaterThanOrEqual(z.need * 1.2 - 1)
  })
  it("the cut fix actually reaches the goal", () => {
    const p = { ...plan, costs: 20000, mrr: 3000, growth: 0.12, target: 30000 }
    const f = fixes(p)
    expect(f.needed).toBe(true)
    expect(f.cut).not.toBeNull()
    const r = simulate(scaleCosts(p, 1 - f.cut!)); expect(r.targetHit <= r.raiseBy || r.defaultAlive).toBe(true)
  })
})

describe("spend plan", () => {
  it("cost schedule adds lines from their start month", () => {
    const at = costAtFor(1000, [{ id: "a", what: "x", cat: "team", monthly: 500, from: 3, to: 0 }])
    expect(at(0)).toBe(1000); expect(at(2)).toBe(1500)
  })
  it("the cut fix delivers the cut it promises when a spend plan is on", () => {
    // m.costs is month-1 costs (today's spend + plan lines); cutting from it double-counts the lines
    const x = { ...PRESETS.blckout.inputs, costs: 9000, usePlan: true, items: [
      { id: "a", what: "Ads", cat: "marketing" as const, monthly: 1500, from: 1, to: 0 },
      { id: "b", what: "Legal", cat: "ops" as const, monthly: 400, from: 1, to: 0 }] }
    const m = buildModel(x, "eu", "EUR")
    const after = makePlan({ ...x, ...cutPatch(m.inputs, 0.8) }).costs
    expect(after).toBeCloseTo(m.costs * 0.8, -2)   // within rounding to the nearest 100
  })
  it("the split of the raise adds up to 100%", () => {
    const x = { ...PRESETS.blckout.inputs, usePlan: true, items: seedItems(9000, 4) }
    const p = makePlan(x)
    const base = simulate(p)
    const f = fundsSplit(x, p, base, sizeRaise({ ...p, raise: 0 }), base.defaultAlive)
    expect(f.rows.reduce((a, r) => a + r.pct, 0)).toBe(100)
  })
})

describe("real cases", () => {
  it("every case has a source and finite inputs", () => {
    for (const c of Object.values(REAL_CASES)) {
      expect(c.cites.length).toBeGreaterThan(0)
      for (const k of ["raise", "pre", "cash", "mrr", "growth", "margin", "costs", "target"] as const) expect(Number.isFinite(c.inputs[k])).toBe(true)
    }
  })
})

describe("Bob quick answers", () => {
  it("answers every quick question for every case without NaN", () => {
    for (const k of Object.keys(PRESETS)) {
      const p = PRESETS[k]
      const m = buildModel(p.inputs, p.region, p.ccy, !!p.crowd)
      for (const q of QUICK) { const a = answer(q.id, m, p.inputs, p.industry); expect(a.text).not.toMatch(/NaN|undefined|Infinity/) }
    }
  })
})
