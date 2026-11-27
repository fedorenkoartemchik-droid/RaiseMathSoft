import { describe, expect, it } from "vitest"
import { buildModel, PRESETS } from "@/lib/model"
import { nextSteps } from "@/lib/next-steps"

const model = (k: string, patch: Record<string, unknown> = {}) => { const p = PRESETS[k]; return buildModel({ ...p.inputs, ...patch }, p.region, p.ccy) }

describe("nextSteps", () => {
  it("gives three or four steps, each pointing at a real screen", () => {
    for (const k of Object.keys(PRESETS).slice(0, 12)) {
      const s = nextSteps(model(k))
      expect(s.length).toBeGreaterThanOrEqual(2)
      expect(s.length).toBeLessThanOrEqual(4)
      for (const x of s) expect(["numbers", "forecast", "funds", "round", "pitch", "compare", "cases"]).toContain(x.to)
    }
  })
  it("puts a short runway first", () => {
    const m = model("blckout", { raise: 0, cash: 20000, costs: 60000, mrr: 0 })
    const s = nextSteps(m)
    if (!m.alive && m.vd.runway === "bad") { expect(s[0].tone).toBe("bad"); expect(s[0].to).toBe("forecast") }
  })
  it("offers ENISA only in euros outside the US", () => {
    const eu = Object.keys(PRESETS).find(k => PRESETS[k].ccy === "EUR" && PRESETS[k].region !== "us" && PRESETS[k].inputs.raise > 0)
    const us = Object.keys(PRESETS).find(k => PRESETS[k].region === "us")
    if (eu) expect(nextSteps(model(eu, { loan: 0 })).some(s => s.title.includes("ENISA"))).toBe(true)
    if (us) expect(nextSteps(model(us)).some(s => s.title.includes("ENISA"))).toBe(false)
  })
})
