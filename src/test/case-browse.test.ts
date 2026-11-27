import { describe, expect, it } from "vitest"
import { PRESETS } from "@/lib/model"
import { closestCases, filterCases, initialOf, moneyOf, NO_FILTERS } from "@/lib/case-browse"

const all = Object.entries(PRESETS).filter(([, p]) => p.real)
const base = PRESETS.blckout.inputs

describe("case browsing", () => {
  it("badge letter is the first letter or digit, upper-cased", () => {
    expect(initialOf("Cal.com (2022 Series A)")).toBe("C")
    expect(initialOf("xigxag")).toBe("X")
    expect(initialOf("8vc")).toBe("8")
    expect(initialOf("")).toBe("?")
  })
  it("money position uses gross profit against costs", () => {
    expect(moneyOf({ inputs: { ...base, mrr: 0 } })).toBe("pre")
    expect(moneyOf({ inputs: { ...base, mrr: 1000, margin: 80, costs: 5000 } })).toBe("revenue")
    expect(moneyOf({ inputs: { ...base, mrr: 10000, margin: 80, costs: 8000 } })).toBe("covers")
    expect(moneyOf({ inputs: { ...base, mrr: 10000, margin: 70, costs: 8000 } })).toBe("revenue")
  })
  it("no filter returns every real company; each filter narrows", () => {
    expect(filterCases(all, NO_FILTERS)).toHaveLength(all.length)
    const saas = filterCases(all, { ...NO_FILTERS, group: "saas" })
    expect(saas.length).toBeGreaterThan(0)
    expect(saas.every(([, p]) => p.group === "saas")).toBe(true)
    const covers = filterCases(all, { ...NO_FILTERS, money: "covers" })
    expect(covers.length).toBeGreaterThan(0)
    expect(covers.length).toBeLessThan(all.length / 2)
  })
  it("closest puts same-industry, same-stage companies first and skips the open one", () => {
    const me = { industry: "saas", stage: "seed" as const, inputs: { ...base, mrr: 20000, costs: 15000, margin: 80 } }
    const top = closestCases(all, me, 6)
    expect(top).toHaveLength(6)
    expect(top[0][1].industry).toBe("saas")
    expect(top[0][1].stage).toBe("seed")
    const k = top[0][0]
    expect(closestCases(all, me, 6, k).some(([x]) => x === k)).toBe(false)
  })
})
