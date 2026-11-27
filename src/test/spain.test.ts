import { describe, expect, it } from "vitest"
import { SPAIN_SECTOR_INFO, breakEvenAge, percentile, spainPeers } from "@/lib/spain"
import { SPAIN_SECTORS as D } from "@/lib/spain-data"

// The SABI dataset is licensed and not in the public code (src/lib/spain-data.ts is an empty stand-in here),
// so the tests that check the data itself run only where the real file is present.
const hasData = D.all.raised.length > 0

describe.skipIf(!hasData)("Spain benchmarks (SABI aggregates)", () => {
  it("keeps every published row at 25 companies or more, with ordered percentiles", () => {
    for (const sector of Object.values(D)) for (const rows of [sector.raised, sector.bootstrapped, sector.all]) for (const r of rows) {
      expect(r.n).toBeGreaterThanOrEqual(25)
      for (const q of [r.ebitda, r.revenue].filter(Boolean) as number[][]) {
        expect(q).toHaveLength(5)
        for (let i = 1; i < 5; i++) expect(q[i]).toBeGreaterThanOrEqual(q[i - 1])
      }
      if (r.revenue) expect(r.nRev).toBeGreaterThanOrEqual(25)
      expect(r.profitable).toBeGreaterThanOrEqual(0); expect(r.profitable).toBeLessThanOrEqual(1)
    }
  })
  it("the public sector list matches the paid data's totals", () => {
    for (const [k, info] of Object.entries(SPAIN_SECTOR_INFO)) {
      const { raised, bootstrapped, all, ...meta } = D[k as keyof typeof D]
      expect(meta).toEqual(info)
    }
  })
  it("reads percentiles off the stored quantiles", () => {
    const q = [-100, 0, 100, 200, 400]
    expect(percentile(100, q)).toBeCloseTo(0.5)
    expect(percentile(150, q)).toBeCloseTo(0.625)
    expect(percentile(-500, q)).toBe(0.05)
    expect(percentile(1e9, q)).toBe(0.95)
  })
  it("clamps ages it doesn't have", () => {
    expect(spainPeers(D, "raised", 99).age).toBe(D.all.raised[D.all.raised.length - 1].age)
    expect(spainPeers(D, "raised", 3).age).toBe(3)
  })
  it("funded companies break even later than bootstrapped ones", () => {
    expect(breakEvenAge(D, "bootstrapped")).toBe(0)
    expect(breakEvenAge(D, "raised")!).toBeGreaterThan(3)
  })
})

describe("Spain by sector", () => {
  it("maps every app industry to a Spanish sector", async () => {
    const { INDUSTRIES } = await import("@/lib/benchmarks")
    const { INDUSTRY_TO_SPAIN } = await import("@/lib/spain")
    for (const i of INDUSTRIES) expect(INDUSTRY_TO_SPAIN[i.id]).toBeTruthy()
  })
  it.skipIf(!hasData)("falls back to all tech when a sector has too few companies at an age", () => {
    expect(spainPeers(D, "raised", 3, "software").fallback).toBe(false)
    const thin = spainPeers(D, "raised", 0, "biotech")
    expect(thin.fallback).toBe(true)
    expect(thin.age).toBe(0)
  })
})
