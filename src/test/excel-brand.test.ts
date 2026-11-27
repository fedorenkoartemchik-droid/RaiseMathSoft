import { describe, expect, it } from "vitest"
import ExcelJS from "exceljs"
import { brandedWorkbook } from "@/lib/excel-brand"
import { a1, cashFlowWorkbook } from "@/lib/workbook"
import { PRESETS, buildModel } from "@/lib/model"

const model = (k: string) => { const p = PRESETS[k]; return buildModel(p.inputs, p.region, p.ccy, !!p.crowd) }

describe("branded cash-flow workbook", () => {
  it("adds a cover with the logo and keeps every formula and cached value of every sheet", async () => {
    const m = model("blckout"), specs = cashFlowWorkbook(m)
    const buf = await brandedWorkbook(ExcelJS, specs, { company: m.name, currency: m.ccyName, date: "10 November 2026" })
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf)
    expect(wb.worksheets.map(w => w.name)).toEqual(["Raise Maths", ...specs.map(s => s.name)])
    const cover = wb.getWorksheet("Raise Maths")!
    expect(cover.getImages()).toHaveLength(1)
    expect(String(cover.getCell("B7").value)).toBe("Cash-flow model")
    for (const s of specs) {
      const ws = wb.getWorksheet(s.name)!
      s.rows.forEach((row, r) => row.forEach((cell, c) => {
        if (cell == null || cell === "") return
        const got = ws.getCell(a1(r, c)).value as any
        if (typeof cell === "object" && cell.f) { expect(got.formula).toBe(cell.f); expect(got.result ?? (typeof cell.v === "number" ? 0 : "")).toEqual(cell.v) } // ExcelJS reads a cached 0 or "" back as undefined; the file has it
        else expect(got).toEqual(typeof cell === "object" ? cell.v : cell)
      }))
    }
  })
  it("points the cover's answers at the Summary and Round sheets", async () => {
    const m = model("blckout"), specs = cashFlowWorkbook(m)
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await brandedWorkbook(ExcelJS, specs, { company: m.name, currency: m.ccyName }))
    const formulas: string[] = []
    wb.getWorksheet("Raise Maths")!.eachRow(row => row.eachCell(c => { const v = c.value as any; if (v?.formula) formulas.push(v.formula) }))
    expect(formulas.some(f => f.startsWith("Summary!$B$"))).toBe(true)
    expect(formulas.some(f => f.startsWith("Round!$B$"))).toBe(true)
  })
})
