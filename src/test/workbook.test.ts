import { describe, expect, it } from "vitest"
import { a1, cashFlowWorkbook, type Cell, type SheetSpec } from "@/lib/workbook"
import { PRESETS, buildModel, makePlan, type Inputs } from "@/lib/model"
import { sizeRaise } from "@/lib/forecast"
import { seedItems } from "@/lib/funds"

const model = (k: string, over: Partial<Inputs> = {}) => { const p = PRESETS[k]; return buildModel({ ...p.inputs, ...over }, p.region, p.ccy, !!p.crowd) }
const sheet = (wb: SheetSpec[], name: string) => { const s = wb.find(s => s.name === name); if (!s) throw new Error(`no sheet ${name}`); return s }
const val = (c: Cell | undefined) => (c != null && typeof c === "object" ? c.v : c)
const fml = (c: Cell | undefined) => (c != null && typeof c === "object" ? c.f : undefined)
const byLabel = (s: SheetSpec, label: string) => { const r = s.rows.find(r => r[0] === label); if (!r) throw new Error(`no row ${label}`); return r[1] }
const months = (n: number, text: string) => (isFinite(n) ? n : text)

describe("cash-flow workbook", () => {
  it("encodes cell addresses", () => {
    expect([a1(0, 0), a1(1, 25), a1(0, 26), a1(9, 701)]).toEqual(["A1", "Z2", "AA1", "ZZ10"])
  })

  it("has one forecast row per simulated month, with the engine's numbers cached", () => {
    const long = model("blckout", { raise: 5_000_000, growth: 1 }) // outlasts 48 months without break-even
    expect(long.base.rows.length).toBe(120)
    for (const m of [model("blckout"), long]) {
      const rows = sheet(cashFlowWorkbook(m), "Forecast").rows.slice(1)
      expect(rows).toHaveLength(m.base.rows.length)
      rows.forEach((r, i) => {
        const e = m.base.rows[i]
        expect([val(r[0]), val(r[1]), val(r[2]), val(r[3]), val(r[4]), val(r[5])]).toEqual([e.month, e.mrr, e.costs, e.gross, e.net, e.cash])
      })
    }
  })

  it("summary agrees with the model for every preset", () => {
    for (const k of Object.keys(PRESETS)) {
      const m = model(k), b = m.base, s = sheet(cashFlowWorkbook(m), "Summary")
      expect(val(byLabel(s, "Cash runs out in month")), k).toEqual(months(b.cashOut, "never in the forecast"))
      expect(val(byLabel(s, "Months of runway")), k).toEqual(isFinite(b.cashOut) ? b.cashOut - 1 : "lasts the whole forecast")
      expect(val(byLabel(s, "Start raising by month")), k).toEqual(months(b.raiseBy, "no deadline in the forecast"))
      expect(val(byLabel(s, "Break-even month")), k).toEqual(months(b.breakeven, "not in the forecast"))
      expect(val(byLabel(s, "Default alive?")), k).toBe(b.defaultAlive ? "yes" : "no")
      expect(val(byLabel(s, "Lowest cash")), k).toBe(b.trough.cash)
      expect(val(byLabel(s, "Lowest cash in month")), k).toBe(b.trough.month)
      expect(val(byLabel(s, "Milestone reached in month")), k).toEqual(months(b.targetHit, "not reached in the forecast"))
      for (const sc of ["bear", "bull"] as const) {
        const r = m.sc[sc]
        expect(val(byLabel(s, `${m.sc[sc].label} case: months of runway`)), `${k} ${sc}`).toEqual(isFinite(r.cashOut) ? r.cashOut - 1 : "lasts the whole forecast")
      }
    }
  })

  it("annual totals add up the months", () => {
    const m = model("blckout"), rows = sheet(cashFlowWorkbook(m), "Annual").rows.slice(1)
    expect(rows).toHaveLength(Math.ceil(m.base.rows.length / 12))
    rows.forEach((r, y) => {
      const yr = m.base.rows.slice(y * 12, y * 12 + 12)
      expect(val(r[2])).toBeCloseTo(yr.reduce((a, w) => a + w.mrr, 0), 6)
      expect(val(r[5])).toBeCloseTo(yr.reduce((a, w) => a + w.net, 0), 6)
      expect(val(r[6])).toBe(yr[yr.length - 1].cash)
      expect(fml(r[2])).toBe(`SUM(Forecast!B${y * 12 + 2}:B${y * 12 + 1 + yr.length})`)
    })
  })

  it("runs on the raise the model ran on, so 'Tell me my number' exports the sized raise", () => {
    const x = PRESETS.blckout.inputs
    const z = sizeRaise({ ...makePlan(x), raise: 0 }, x.buffer / 100)
    expect(z.ok).toBe(true)
    const m = buildModel({ ...x, raise: z.ok ? z.raise : 0 }, "eu", "EUR")
    const wb = cashFlowWorkbook(m)
    expect(val(byLabel(sheet(wb, "Inputs"), "Raise"))).toBe(m.raise)
    expect(val(sheet(wb, "Forecast").rows[1][5])).toBe(m.base.rows[0].cash)
  })

  it("writes spend-plan costs as values and plain costs as formulas on the inputs", () => {
    const plain = sheet(cashFlowWorkbook(model("blckout")), "Forecast").rows[1]
    const planned = sheet(cashFlowWorkbook(model("blckout", { usePlan: true, items: seedItems(9000, 4) })), "Forecast").rows[1]
    expect(fml(plain[2])).toMatch(/^Inputs!/)
    expect(fml(planned[2])).toBeUndefined()
  })

  it("uses only functions every spreadsheet app reads, and only references sheets in the file", () => {
    const allowed = new Set(["IF", "AND", "MATCH", "IFERROR", "ISNUMBER", "MAX", "MIN", "SUM"])
    for (const m of [model("blckout"), model("blckout", { usePlan: true, items: seedItems(9000, 4) }), model("bufferA")]) {
      const wb = cashFlowWorkbook(m), names = new Set(wb.map(s => s.name))
      const formulas = wb.flatMap(s => s.rows.flat().map(fml)).filter((f): f is string => !!f)
      expect(formulas.length).toBeGreaterThan(100)
      for (const f of formulas) {
        for (const [, fn] of f.matchAll(/([A-Z][A-Z0-9.]*)\(/g)) expect(allowed.has(fn), `${fn} in ${f}`).toBe(true)
        for (const [, ref] of f.matchAll(/([A-Za-z ]+)!/g)) expect(names.has(ref), `${ref} in ${f}`).toBe(true)
      }
    }
  })

  it("adds no option pool when there is no round", () => {
    const none = model("blckout", { raise: 0, inst: "none", pool: 10 })
    const r = sheet(cashFlowWorkbook(none), "Round")
    expect(val(byLabel(r, "Founders keep"))).toBeCloseTo(1, 9)
    expect(val(byLabel(r, "New investors own"))).toBe(0)
    expect(val(byLabel(r, "Option pool after the round"))).toBe(0)
    const raised = model("blckout", { raise: 500_000, inst: "none", pool: 10 })
    expect(val(byLabel(sheet(cashFlowWorkbook(raised), "Round"), "Option pool after the round"))).toBeCloseTo(0.1, 9)
    expect(raised.pr.founderPct).toBeLessThan(0.9)
  })
})
