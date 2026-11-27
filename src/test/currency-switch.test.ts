import { describe, it, expect } from "vitest"
import { PRESETS, convertInputs, buildModel } from "@/lib/model"
import { PER_EUR } from "@/lib/benchmarks"

describe("switching currency converts amounts", () => {
  const x = PRESETS.blckout.inputs
  it("EUR to USD multiplies every amount by the ECB rate", () => {
    const y = convertInputs(x, "EUR", "USD")!
    expect(y.raise).toBe(Math.round(250000 * PER_EUR.USD))
    expect(y.pre).toBe(Math.round(1750000 * PER_EUR.USD))
    expect(y.costs).toBe(Math.round(9000 * PER_EUR.USD))
    expect(y.revStartMrr).toBe(Math.round(1500 * PER_EUR.USD))
    expect(y.items[0].monthly).toBe(Math.round(x.items[0].monthly * PER_EUR.USD))
  })
  it("leaves percentages, months and text alone", () => {
    const y = convertInputs(x, "EUR", "GBP")!
    for (const k of ["growth", "margin", "costGrowth", "revStart", "window", "pool", "buffer", "idisc", "s1", "s2", "name"] as const) expect(y[k]).toEqual(x[k])
  })
  it("keeps the company the same: runway and dilution don't move", () => {
    const a = buildModel(x, "eu", "EUR"), b = buildModel(convertInputs(x, "EUR", "JPY")!, "eu", "JPY")
    expect(b.pr.newInvestorPct).toBeCloseTo(a.pr.newInvestorPct, 4)
    expect(b.post / PER_EUR.JPY).toBeCloseTo(a.post, -2)
  })
  it("a round trip lands back within rounding", () => {
    const y = convertInputs(convertInputs(x, "EUR", "GBP")!, "GBP", "EUR")!
    expect(Math.abs(y.raise - x.raise)).toBeLessThanOrEqual(2)
  })
  it("returns null when the ECB has no rate (UAH)", () => {
    expect(convertInputs(x, "EUR", "UAH")).toBeNull()
    expect(convertInputs(x, "UAH", "EUR")).toBeNull()
  })
  it("same currency is a no-op", () => { expect(convertInputs(x, "EUR", "EUR")).toBe(x) })
})
