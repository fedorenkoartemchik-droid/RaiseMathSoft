import { describe, expect, it } from "vitest"
import { ENISA, enisaMax, enisaProblems, enisaSchedule } from "@/lib/enisa"
import { PRESETS, buildModel } from "@/lib/model"
import { cashFlowWorkbook } from "@/lib/workbook"

const blckout = (extra = {}) => { const p = PRESETS.blckout; return buildModel({ ...p.inputs, ...extra }, p.region, "EUR", !!p.crowd) }

describe("ENISA schedule", () => {
  const s = enisaSchedule(200_000, 3, 120, 0.07)
  it("lands the loan less the 0.5% fee in the chosen month", () => {
    expect(s.flows[3]).toBeCloseTo(199_000)
    expect(s.flows.slice(0, 3).every(v => v === 0)).toBe(true)
  })
  it("charges only interest during the 2-year grace, then repays everything in 20 quarters by year 7", () => {
    const grace = s.flows.slice(4, 4 + ENISA.graceMonths)
    for (const v of grace) expect(v).toBeCloseTo(-200_000 * 0.07 / 12)
    const repaid = s.flows.reduce((a, v) => a + (v < 0 ? -v : 0), 0) - s.interest
    expect(repaid).toBeCloseTo(200_000)
    expect(s.quarterly).toBeCloseTo(10_000)
    expect(s.repayTo - s.repayFrom).toBe(57)
    expect(s.flows.slice(3 + ENISA.termMonths + 1).every(v => v === 0)).toBe(true)
  })
})

describe("ENISA rules", () => {
  it("needs own funds at least equal to the loan, within 25k–1.5M", () => {
    expect(enisaProblems(100_000, 150_000)).toEqual([])
    expect(enisaProblems(200_000, 150_000)).toHaveLength(1)
    expect(enisaProblems(10_000, 150_000)[0]).toMatch(/25,000/)
    expect(enisaMax(2_000_000)).toBe(1_500_000)
    expect(enisaMax(123_456)).toBe(123_000)
  })
})

describe("ENISA in the model", () => {
  it("adds runway and cuts the equity needed for the milestone", () => {
    const no = blckout(), yes = blckout({ loan: 200_000, ownFunds: 50_000 })
    expect(yes.enisa.runwayNo).toBe(no.runway)
    expect(yes.runway >= no.runway).toBe(true)
    if (yes.enisa.equityNo != null && yes.enisa.equityWith != null) {
      expect(yes.enisa.equityWith).toBeLessThan(yes.enisa.equityNo)
      expect(yes.enisa.keepWith!).toBeGreaterThan(yes.enisa.keepNo!)
    }
    // the own-funds rule: equity raised plus own funds today must cover the loan
    expect(yes.enisa.equityWith! + 50_000).toBeGreaterThanOrEqual(200_000)
    // break-even stays an operating test
    expect(yes.base.breakeven).toBe(no.base.breakeven)
  })
  it("puts the loan cash in column K and in the cash formulas of the workbook", () => {
    const sheets = cashFlowWorkbook(blckout({ loan: 200_000, ownFunds: 50_000 }))
    const f = sheets.find(s => s.name === "Forecast")!
    expect(f.rows[0][10]).toBe("ENISA loan cash")
    expect((f.rows[2][5] as { f: string }).f).toMatch(/\+K3$/)
    expect((sheets.find(s => s.name === "Scenarios")!.rows[2][4] as { f: string }).f).toMatch(/Forecast!K3$/)
    expect(cashFlowWorkbook(blckout()).find(s => s.name === "Forecast")!.rows[0]).toHaveLength(10)
  })
})
