import { describe, expect, it } from "vitest"
import { ENISA_LINES, EURIBOR_OCT_2026, bestLine, enisaCost, enisaMax, fundingStack, neotecGrant } from "./funding-stack"
import { RULES, RULES_CHECKED, checkedLabel } from "./funding-rules"

describe("ENISA", () => {
  it("lends up to own funds (1:1), capped by the line", () => {
    expect(enisaMax("startups", 60_000).amount).toBe(60_000)
    expect(enisaMax("startups", 2_000_000).amount).toBe(1_500_000)
    expect(enisaMax("startups", 2_000_000).capped).toBe(true)
  })
  it("under-40 line needs only 50% own funds, up to €75k", () => {
    expect(enisaMax("jovenes", 30_000).amount).toBe(60_000)
    expect(enisaMax("jovenes", 100_000).amount).toBe(75_000)
  })
  it("below the €25k minimum there's no loan", () => expect(enisaMax("startups", 10_000).amount).toBe(0))
  it("equity needed to unlock the full line", () => {
    expect(enisaMax("startups", 50_000).toFull).toBe(1_450_000)
    expect(enisaMax("jovenes", 20_000).toFull).toBe(17_500)
  })
  it("first tranche at Euribor 3.239% + 4 points: about €14.5k a year on €200k", () => {
    const c = enisaCost(200_000)
    expect(c.rate).toBeCloseTo(0.07239, 5)
    expect(c.yearly).toBeCloseTo(14_478, 0)
    expect(c.fee).toBe(1_000)
    expect(EURIBOR_OCT_2026).toBe(0.03239)
  })
  it("line caps match the published 2026 lines: Jóvenes up to €75k, Startups y Pymes up to €1.5M", () => {
    expect([ENISA_LINES.jovenes.max, ENISA_LINES.startups.max]).toEqual([75_000, 1_500_000])
  })
  it("doesn't pick Jóvenes Emprendedores while ENISA no longer lists it", () => {
    expect(ENISA_LINES.jovenes.listed).toBe(false)
    expect(bestLine({ young: true, ageMonths: 14, ownFunds: 30_000 })).toBe("startups")
    expect(bestLine({ young: false, ageMonths: 6, ownFunds: 30_000 })).toBe("startups")
  })
})

describe("Neotec", () => {
  const ok = { ageMonths: 18, capital: 20_000, tech: true, phd: false }
  it("70% of budget, capped at €250k", () => {
    expect(neotecGrant({ ...ok, budget: 300_000 }).grant).toBe(210_000)
    expect(neotecGrant({ ...ok, budget: 750_000 }).grant).toBe(250_000)
  })
  it("with a PhD: 85%, capped at €325k", () => expect(neotecGrant({ ...ok, phd: true, budget: 300_000 }).grant).toBe(255_000))
  it("Autopilot Tech SL, Neotec 2025: €432,300 budget with a PhD + €10k training = €335,000", () => {
    expect(neotecGrant({ ...ok, phd: true, budget: 432_300, training: 10_000 }).total).toBe(335_000)
  })
  it("advance is 60%, capped at €150k", () => {
    expect(neotecGrant({ ...ok, budget: 300_000 }).advance).toBe(126_000)
    expect(neotecGrant({ ...ok, budget: 750_000 }).advance).toBe(150_000)
  })
  it("ineligible: too old, too little capital, budget under €175k, not tech", () => {
    expect(neotecGrant({ ...ok, ageMonths: 40, budget: 300_000 }).eligible).toBe(false)
    expect(neotecGrant({ ...ok, capital: 3_000, budget: 300_000 }).eligible).toBe(false)
    expect(neotecGrant({ ...ok, budget: 150_000 }).eligible).toBe(false)
    expect(neotecGrant({ ...ok, tech: false, budget: 300_000 }).grant).toBe(0)
  })
})

describe("funding stack", () => {
  it("equity unlocks ENISA; the stack sells less than raising it all as equity", () => {
    const s = fundingStack({ equity: 150_000, pre: 1_500_000, ownFunds: 50_000, line: "startups", neotec: 210_000 })
    expect(s.before.amount).toBe(50_000)
    expect(s.after.amount).toBe(200_000)
    expect(s.total).toBe(560_000)
    expect(s.dilution).toBeCloseTo(150 / 1650, 5)
    expect(s.allEquity).toBeCloseTo(560 / 2060, 5)
    expect(s.saved).toBeGreaterThan(0.18)
  })
})

describe("funding rules file", () => {
  it("every rule has a source, an https link and a check date no later than the file's", () => {
    for (const [id, r] of Object.entries(RULES)) {
      expect(r.source.url.startsWith("https://"), id).toBe(true)
      expect(r.en && r.es, id).toBeTruthy()
      expect(/^\d{4}-\d{2}-\d{2}$/.test(r.checked), id).toBe(true)
      expect(r.checked <= RULES_CHECKED, id).toBe(true)
    }
  })
  it("rules not published by an official source say so", () => {
    for (const [id, r] of Object.entries(RULES)) if (!r.source.official) expect(r.note, id).toBeTruthy()
  })
  it("formats the check date in both languages", () => {
    expect(checkedLabel("2026-11-26", false)).toBe("26 Nov 2026")
    expect(checkedLabel("2026-11-26", true)).toBe("26 nov 2026")
  })
})
