import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { LESSON1_QUIZ, LESSON_SOURCES, MODULES, REAL_ROUNDS, STAGE_FOR, raiseNeeded, roundMath, runwayCheck, stakePath } from "./lessons"

const page = readFileSync(new URL("../components/learn/L1.tsx", import.meta.url), "utf8")
const data = readFileSync(new URL("./lessons.ts", import.meta.url), "utf8")

describe("round maths", () => {
  it("post-money, dilution and stake after", () => {
    const r = roundMath(4_000_000, 1_000_000, 0.8)
    expect(r.post).toBe(5_000_000)
    expect(r.dilution).toBeCloseTo(0.2)
    expect(r.after).toBeCloseTo(0.64)
  })
  it("a path compounds, and no raise means no dilution", () => {
    expect(stakePath([{ name: "a", raise: 1, pre: 4 }, { name: "b", raise: 1, pre: 3 }])[1].after).toBeCloseTo(0.6)
    expect(roundMath(0, 0).dilution).toBe(0)
  })
})

describe("lesson 1: runway and raise", () => {
  it("net burn and runway", () => {
    const r = runwayCheck(120_000, 15_000, 5_000)
    expect(r.net).toBe(10_000)
    expect(r.runway).toBe(12)
    expect(r.verdict).toBe("start")
  })
  it("verdict bands follow 18 / 12 / 6 months", () => {
    expect(runwayCheck(190_000, 10_000, 0).verdict).toBe("early")
    expect(runwayCheck(180_000, 10_000, 0).verdict).toBe("start")
    expect(runwayCheck(110_000, 10_000, 0).verdict).toBe("late")
    expect(runwayCheck(50_000, 10_000, 0).verdict).toBe("urgent")
    const p = runwayCheck(10_000, 5_000, 6_000)
    expect(p.verdict).toBe("profitable")
    expect(p.runway).toBe(Infinity)
  })
  it("raise counts today's cash and never goes negative", () => {
    expect(raiseNeeded(24, 25_000, 5_000, 60_000)).toEqual({ net: 20_000, total: 480_000, raise: 420_000 })
    expect(raiseNeeded(24, 5_000, 1_000, 1_000_000).raise).toBe(0)
    expect(raiseNeeded(24, 5_000, 9_000, 0).net).toBe(0)
  })
  it("stage defaults: pre-seed €2.4M, seed €5.6M (PitchBook Europe)", () => {
    expect(STAGE_FOR.find(s => s.built === "prototype")!.pre).toBe(2_400_000)
    expect(STAGE_FOR.find(s => s.built === "paying")!.pre).toBe(5_600_000)
  })
  it("real rounds: Disco 3.8%, Impossibrew 9.7%", () => {
    const [disco, imp] = REAL_ROUNDS.map(r => roundMath(r.pre, r.raise).dilution)
    expect(disco).toBeCloseTo(0.0378, 3)
    expect(imp).toBeCloseTo(0.0967, 3)
    expect(REAL_ROUNDS[1].raise / REAL_ROUNDS[0].raise).toBeGreaterThan(8)
  })
})

describe("lesson content", () => {
  const ids = new Set(LESSON_SOURCES.map(s => s.id))
  it("every cited source exists, and every listed source is cited", () => {
    const cited = new Set([...page.matchAll(/<Ref id="(\w+)"/g)].map(m => m[1]))
    for (const r of REAL_ROUNDS) cited.add(r.src)
    for (const id of cited) expect(ids.has(id)).toBe(true)
    for (const id of ids) expect(cited.has(id)).toBe(true)
  })
  it("source ids are unique and urls are https", () => {
    expect(ids.size).toBe(LESSON_SOURCES.length)
    for (const s of LESSON_SOURCES) expect(s.url.startsWith("https://")).toBe(true)
  })
  it("quiz: four options, one correct, a reason for each", () => {
    for (const q of LESSON1_QUIZ) {
      expect(q.options.length).toBe(4)
      q.options.forEach((o, i) => { expect(o.why.length).toBeGreaterThan(10); expect(o.why.startsWith("Correct!")).toBe(i === q.answer) })
    }
  })
  it("quiz arithmetic holds", () => {
    expect(runwayCheck(120_000, 15_000, 5_000).runway).toBe(12)
    expect(raiseNeeded(24, 25_000, 5_000, 60_000).raise).toBe(420_000)
    expect(roundMath(2_000_000, 500_000).dilution).toBeCloseTo(0.2)
    expect(roundMath(4_000_000, 157_000).dilution).toBeLessThan(0.04)
  })
  it("no old Buffer content lingers", () => {
    expect(data.includes("buffer")).toBe(false)
  })
})

// ---- Lessons 2–8 ----
import { SPAIN_EMPLOYER_SS, capTable, cashPath, fundsPlan, growthMetrics, hashFor, lessonOf, safeOwnership, unitEconomics } from "./lessons"
import * as C from "./lesson-content"

const lessonFile = (n: number) => readFileSync(new URL(`../components/learn/L${n}.tsx`, import.meta.url), "utf8")
  // Lesson 9 embeds the public-money planner, whose citations count towards the lesson
  + (n === 9 ? readFileSync(new URL("../components/FundingStack.tsx", import.meta.url), "utf8") : "")
function cited(src: string) {
  const ids = new Set<string>()
  for (const m of src.matchAll(/<Ref id="(\w+)"/g)) ids.add(m[1])
  for (const m of src.matchAll(/\bsrc="(\w+)"/g)) ids.add(m[1])
  for (const m of src.matchAll(/\bsrc=\{\[([^\]]+)\]\}/g)) for (const x of m[1].matchAll(/"(\w+)"/g)) ids.add(x[1])
  return ids
}

describe("lessons 2–9: sources and quizzes", () => {
  const table: [number, { id: string }[], unknown[]][] = [
    [2, C.L2_SOURCES, C.L2_QUIZ], [3, C.L3_SOURCES, C.L3_QUIZ], [4, C.L4_SOURCES, C.L4_QUIZ], [5, C.L5_SOURCES, C.L5_QUIZ],
    [6, C.L6_SOURCES, C.L6_QUIZ], [7, C.L7_SOURCES, C.L7_QUIZ], [8, C.L8_SOURCES, C.L8_QUIZ], [9, C.L9_SOURCES, C.L9_QUIZ],
  ]
  it.each(table)("lesson %i: every cited source is listed and every listed source is cited", (n, sources) => {
    const listed = new Set(sources.map(s => s.id)), used = cited(lessonFile(n))
    expect(listed.size).toBe(sources.length)
    for (const id of used) expect(listed.has(id), `L${n} cites ${id}`).toBe(true)
    for (const id of listed) expect(used.has(id), `L${n} lists ${id} but never cites it`).toBe(true)
  })
  it.each(table)("lesson %i: six questions, four options, one correct, a reason for each", (_n, _s, quiz) => {
    const qs = quiz as typeof LESSON1_QUIZ
    expect(qs.length).toBe(6)
    for (const q of qs) {
      expect(q.options.length).toBe(4)
      q.options.forEach((o, i) => expect(o.why.startsWith("Correct!")).toBe(i === q.answer))
    }
  })
  it("every lesson is open in the outline and routes by hash", () => {
    expect(MODULES.every(m => m.ready)).toBe(true)
    expect(MODULES.length).toBe(9)
    for (let n = 1; n <= 9; n++) expect(lessonOf(hashFor(n))).toBe(n)
    expect(lessonOf("#learn-10")).toBe(1)
  })
})

describe("lesson 2: hires and runway", () => {
  it("Spain employer social security is 30.65% before accident insurance", () => expect(SPAIN_EMPLOYER_SS).toBeCloseTo(0.3065, 4))
  it("€3,000 gross costs about €3,920", () => expect(3000 * (1 + SPAIN_EMPLOYER_SS)).toBeCloseTo(3919.5, 1))
  it("€200k at €10k net burn runs out in the 21st month (20 months of runway)", () => {
    expect(cashPath({ cash: 200_000, spend: 20_000, revenue: 10_000, growth: 0 }).zero).toBe(20)
  })
  it("€5k growing 10% a month catches €20k in about 15 months", () => {
    const r = cashPath({ cash: 10_000_000, spend: 20_000, revenue: 5_000, growth: 0.1 })
    expect(r.breakeven).toBe(15)
    expect(r.alive).toBe(true)
  })
  it("hires shorten runway from their start month", () => {
    const base = cashPath({ cash: 360_000, spend: 20_000, revenue: 0, growth: 0 })
    const hired = cashPath({ cash: 360_000, spend: 20_000, revenue: 0, growth: 0, hires: [{ count: 2, salary: 3000, start: 5 }] })
    expect(hired.zero!).toBeLessThan(base.zero!)
    expect(hired.months[4].spend).toBe(20_000)
    expect(hired.months[5].spend).toBeCloseTo(20_000 + 2 * 3000 * (1 + SPAIN_EMPLOYER_SS))
  })
  it("Fast: $124M lasts about a year at $10M a month", () => {
    expect(C.FAST.raised / (C.FAST.burn - C.FAST.revenue2021 / 12)).toBeCloseTo(12.5, 1)
  })
})

describe("lesson 3: valuation and SAFEs", () => {
  it("post-money SAFE ownership", () => {
    expect(safeOwnership(500_000, 5_000_000)).toBeCloseTo(0.1)
    expect(safeOwnership(300_000, 6_000_000) + safeOwnership(200_000, 8_000_000)).toBeCloseTo(0.075)
  })
  it("Placed App: our dilution matches the published equity offered", () => {
    for (const r of C.PLACED_ROUNDS.filter(r => r.raise)) expect(roundMath(r.pre, r.raise!).dilution).toBeCloseTo(r.sold!, 3)
  })
  it("lowest post-money to sell 15% of a €400k raise", () => expect(400_000 / 0.15).toBeCloseTo(2_666_667, -1))
})

describe("lesson 4: cap tables", () => {
  it("no pool: €1M at €4M pre leaves founders 80%", () => {
    expect(capTable([{ name: "Seed", raise: 1, pre: 4, pool: 0 }])[1].holdings.Founders).toBeCloseTo(0.8)
  })
  it("pool shuffle: a 10% pool before the round leaves founders 70%", () => {
    const h = capTable([{ name: "Seed", raise: 1, pre: 4, pool: 0.1 }])[1].holdings
    expect(h.Founders).toBeCloseTo(0.7)
    expect(h["Option pool"]).toBeCloseTo(0.1)
    expect(Object.values(h).reduce((a, b) => a + b, 0)).toBeCloseTo(1)
  })
  it("holdings always sum to 1 across rounds", () => {
    const t = capTable([{ name: "Pre-seed", raise: 0.5, pre: 2, pool: 0 }, { name: "Seed", raise: 2, pre: 8, pool: 0.12 }, { name: "Series A", raise: 8, pre: 30, pool: 0.12 }])
    for (const r of t) expect(Object.values(r.holdings).reduce((a, b) => a + b, 0)).toBeCloseTo(1)
  })
  it("Placed App: two rounds leave earlier owners about 66.7%", () => {
    expect((1 - C.PLACED_ROUNDS[2].sold!) * (1 - C.PLACED_ROUNDS[3].sold!)).toBeCloseTo(0.667, 3)
  })
})

describe("lesson 5: unit economics", () => {
  it("LTV, CAC and payback", () => {
    const u = unitEconomics({ price: 20, margin: 0.75, churn: 0.05, marketing: 2000, newCustomers: 40 })
    expect(u.ltv).toBeCloseTo(300)
    expect(u.cac).toBe(50)
    expect(u.payback).toBeCloseTo(50 / 15)
    expect(u.lifetime).toBeCloseTo(20)
  })
  it("Blue Apron: recent CAC about five times the average", () => expect(C.BLUE_APRON.recentCac / C.BLUE_APRON.cac).toBeCloseTo(4.9, 1))
})

describe("lesson 6: growth", () => {
  it("doubling in 3 months is about 26% a month", () => expect(growthMetrics({ mrrNow: 2, mrrThen: 1, months: 3, targetArr: 1 }).monthly).toBeCloseTo(0.26, 2))
  it("€240k ARR at 10% a month reaches €1M in about 15 months", () => {
    expect(growthMetrics({ mrrNow: 20_000, mrrThen: 20_000 / 1.1, months: 1, targetArr: 1_000_000 }).toTarget).toBeCloseTo(15, 0)
  })
  it("5% a week is about 24% a month", () => expect(Math.pow(1.05, 52 / 12) - 1).toBeCloseTo(0.235, 2))
  it("ConvertKit 2016: about 5.3× in a year", () => {
    expect(growthMetrics({ mrrNow: C.CONVERTKIT.end2016, mrrThen: C.CONVERTKIT.start2016, months: 12, targetArr: 1 }).yearly).toBeCloseTo(5.29, 2)
  })
})

describe("lesson 7: use of funds", () => {
  it("months covered and what extra spend costs", () => {
    expect(fundsPlan({ raise: 600_000, cash: 0, revenue: 0, lines: [{ name: "a", monthly: 30_000 }], milestone: 12 }).covers).toBe(20)
    expect(fundsPlan({ raise: 600_000, cash: 0, revenue: 0, lines: [{ name: "a", monthly: 30_000 }, { name: "b", monthly: 10_000 }], milestone: 12 }).covers).toBe(15)
  })
  it("Kaldi: about 7.2% at target", () => expect(roundMath(C.KALDI.pre, C.KALDI.target).dilution).toBeCloseTo(0.072, 3))
})

describe("lesson 8: scenarios", () => {
  it("worst case and the cut", () => {
    expect(cashPath({ cash: 240_000, spend: 30_000, revenue: 10_000, growth: 0 }).zero).toBe(12)
    expect(400_000 / (50_000 * 0.8 - 10_000)).toBeCloseTo(13.3, 1)
  })
  it("Airbnb cut about a quarter of staff", () => expect(C.AIRBNB.laidOff / C.AIRBNB.staff).toBeCloseTo(0.253, 3))
})
