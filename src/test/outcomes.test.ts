import { describe, expect, it } from "vitest"
import { MIN_N, OUTCOMES, RATIOS, countBy, quantile, ratio, spread } from "@/lib/outcomes"

describe("winners and shutdowns data", () => {
  it("has the sample sizes promised: 60+ IPOs and 60+ shutdowns", () => {
    expect(countBy("ipo")).toBeGreaterThanOrEqual(60)
    expect(countBy("shutdown")).toBeGreaterThanOrEqual(60)
  })
  it("gives every company at least one source with a real URL, and unique ids", () => {
    const ids = new Set<string>()
    for (const c of OUTCOMES) {
      expect(c.cites.length, c.name).toBeGreaterThan(0)
      for (const s of c.cites) expect(s.url, c.name).toMatch(/^https:\/\/\S+$/)
      expect(ids.has(c.id), c.id).toBe(false); ids.add(c.id)
    }
  })
  it("keeps private-equity re-listings out of the IPO group", () => {
    const names = OUTCOMES.filter(c => c.ending === "ipo").map(c => c.name)
    for (const pe of ["McAfee", "Informatica", "Dynatrace", "SailPoint", "Waystar", "ZoomInfo"]) expect(names).not.toContain(pe)
  })
  it("stores only sane figures", () => {
    for (const c of OUTCOMES) {
      for (const k of ["raised", "revenue", "revenuePrev", "cogs", "burnYear"] as const) if (c[k] != null) expect(c[k]!, `${c.name} ${k}`).toBeGreaterThan(0)
      if (c.founded && c.ended) expect(c.ended).toBeGreaterThanOrEqual(c.founded)
      if (c.revenue != null && c.cogs != null) expect(c.cogs).toBeLessThan(c.revenue)
    }
  })
  it("flags every bounded figure with a note", () => {
    for (const c of OUTCOMES.filter(c => c.bound)) expect(c.bound!.length).toBeGreaterThan(10)
  })
})

describe("ratios", () => {
  it("matches hand-worked S-1 numbers (Zoom, Snowflake)", () => {
    const zoom = OUTCOMES.find(c => c.id === "ipo-zm")!
    expect(ratio(zoom, "growth")).toBeCloseTo(330517 / 151478 - 1, 6)
    expect(ratio(zoom, "lossToRevenue")).toBe(0)        // Zoom made an operating profit
    expect(ratio(zoom, "burnMultiple")).toBe(0)
    const snow = OUTCOMES.find(c => c.id === "ipo-snow")!
    expect(ratio(snow, "grossMargin")).toBeCloseTo((264748 - 116557) / 264748, 6)
    expect(ratio(snow, "burnMultiple")).toBeCloseTo(358088 / (264748 - 96666), 6)
  })
  it("works out Bench's burn multiple from its two published years", () => {
    const bench = OUTCOMES.find(c => c.id === "bench")!
    expect(ratio(bench, "burnMultiple")).toBeCloseTo(15 / 7, 6)
  })
  it("never compares money raised with revenue across currencies", () => {
    for (const c of OUTCOMES.filter(c => c.ccy === "EUR")) expect(ratio(c, "raisedToRevenue")).toBeNull()
  })
  it("interpolates quantiles", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5)
    expect(quantile([5], 0.25)).toBe(5)
  })
  it("has enough IPO cases on every ratio it draws, and reports counts honestly", () => {
    for (const id of ["growth", "grossMargin", "lossToRevenue", "burnMultiple"] as const) expect(spread("ipo", id).n).toBeGreaterThanOrEqual(MIN_N)
    for (const r of RATIOS) { const s = spread("shutdown", r.id); expect(s.n).toBe(s.values.length) }
  })
  it("gives the IPO group medians in the range published benchmarks expect", () => {
    expect(spread("ipo", "growth").median).toBeGreaterThan(0.3)
    expect(spread("ipo", "grossMargin").median).toBeGreaterThan(0.6)
    expect(spread("ipo", "burnMultiple").median).toBeLessThan(2)
  })
})
