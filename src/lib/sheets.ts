// Spreadsheets in and out: a fill-in template, a reader for it, and the cash-flow workbook (built in workbook.ts).
// SheetJS is loaded from cdnjs on first use, integrity-checked, through the same loader as the deck importer
// (src/lib/scripts.ts; URL and hash in src/security/headers.ts).
import type { Inputs, Model } from "@/lib/model"
import { a1, type CellValue, type SheetSpec } from "@/lib/workbook"
import { workbookSheets } from "@/lib/paid"
import { saveFile } from "@/lib/runtime"
import { CDN } from "@/security/headers"
import { loadScript } from "@/lib/scripts"
import { brandedWorkbook } from "@/lib/excel-brand"

/** The SheetJS library, loaded on first use. */
export async function xlsx(): Promise<any> {
  try { await loadScript(CDN.sheetjs) } catch { throw new Error("Couldn't load the spreadsheet library.") }
  return (window as any).XLSX
}

/** The template's rows: what each field is, in plain words, with the unit. Column A is the key the reader matches on. */
export const TEMPLATE: { key: keyof Inputs; label: string; unit: string; note: string }[] = [
  { key: "name", label: "Company name", unit: "text", note: "" },
  { key: "raise", label: "Amount you're raising", unit: "money", note: "0 if you're not raising" },
  { key: "pre", label: "Pre-money valuation", unit: "money", note: "What the company is worth before the new money" },
  { key: "cash", label: "Cash in the bank today", unit: "money", note: "" },
  { key: "mrr", label: "Monthly revenue today", unit: "money", note: "0 if you aren't charging yet" },
  { key: "growth", label: "Revenue growth per month", unit: "%", note: "e.g. 10 for 10%" },
  { key: "margin", label: "Gross margin", unit: "%", note: "Revenue left after payment fees, app-store cut, hosting per user" },
  { key: "costs", label: "Monthly costs today", unit: "money", note: "Salaries, tools, marketing, rent" },
  { key: "costGrowth", label: "Cost growth per month", unit: "%", note: "2–5 is common after a raise" },
  { key: "revStart", label: "Revenue starts in month", unit: "months", note: "0 if you already earn" },
  { key: "revStartMrr", label: "Revenue in the first paid month", unit: "money", note: "Only if revenue starts later" },
  { key: "target", label: "Monthly revenue the next round needs", unit: "money", note: "Your milestone" },
  { key: "window", label: "Months to close the next round", unit: "months", note: "Usually 3–6" },
  { key: "pool", label: "Option pool after the round", unit: "%", note: "Usually 10" },
]

export async function templateFile(x?: Inputs): Promise<ArrayBuffer> {
  const X = await xlsx()
  const rows = [["key", "What it is", "Your number", "Unit", "Notes"], ...TEMPLATE.map(t => [t.key, t.label, x ? (x as any)[t.key] : "", t.unit, t.note])]
  const ws = X.utils.aoa_to_sheet(rows)
  ws["!cols"] = [{ wch: 12 }, { wch: 38 }, { wch: 16 }, { wch: 9 }, { wch: 60 }]
  const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, "Raise Maths")
  return X.write(wb, { type: "array", bookType: "xlsx" })
}

/** Read our template (or any sheet with a "key" column using our keys). Returns null when the file isn't one. */
export async function readTemplate(file: File): Promise<{ patch: Partial<Inputs>; keys: (keyof Inputs)[] } | null> {
  const X = await xlsx()
  const wb = X.read(await file.arrayBuffer(), { type: "array" })
  const keys = new Set(TEMPLATE.map(t => t.key as string))
  for (const n of wb.SheetNames) {
    const rows: any[][] = X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true })
    const patch: any = {}, got: (keyof Inputs)[] = []
    for (const r of rows) {
      const k = String(r?.[0] ?? "").trim()
      if (!keys.has(k)) continue
      const v = r[2]
      if (v === "" || v == null) continue
      if (k === "name") { patch.name = String(v).slice(0, 60); got.push("name"); continue }
      const num = typeof v === "number" ? v : Number(String(v).replace(/[^0-9.\-]/g, ""))
      if (!isFinite(num)) continue
      patch[k] = k === "revStart" || k === "window" ? Math.max(0, Math.round(num)) : Math.max(0, num)
      got.push(k as keyof Inputs)
    }
    if (got.length) return { patch, keys: got }
  }
  return null
}

/** Sheet specs (see workbook.ts) → a SheetJS workbook. Each cell keeps its formula, cached value and number format. */
export function toWorkbook(X: any, specs: SheetSpec[]) {
  const wb = X.utils.book_new()
  for (const s of specs) {
    const ws: Record<string, unknown> = {}
    let width = 1
    s.rows.forEach((row, r) => row.forEach((cell, c) => {
      if (cell == null || cell === "") return
      const o: { v: CellValue; f?: string; z?: string } = typeof cell === "object" ? cell : { v: cell }
      ws[a1(r, c)] = { t: typeof o.v === "number" ? "n" : "s", v: o.v, ...(o.f ? { f: o.f } : {}), ...(o.z ? { z: o.z } : {}) }
      width = Math.max(width, c + 1)
    }))
    ws["!ref"] = `A1:${a1(Math.max(0, s.rows.length - 1), width - 1)}`
    if (s.cols) ws["!cols"] = s.cols.map(wch => ({ wch }))
    X.utils.book_append_sheet(wb, ws, s.name)
  }
  return wb
}

/** ExcelJS, loaded on first use: it writes the styled workbook (logo, colours, print setup). */
export async function excelJS(): Promise<any> {
  try { await loadScript(CDN.exceljs) } catch { throw new Error("Couldn't load the spreadsheet library.") }
  return (window as any).ExcelJS
}

/** The cash-flow workbook for a model (cover, summary, inputs, monthly forecast, years, scenarios, funds, round) as .xlsx
 *  bytes, in the Raise Maths look. The sheets come from the server (a Pro feature: POST /api/exports); this page only
 *  styles them. Falls back to the plain SheetJS file if ExcelJS can't load, so the export never breaks.
 *  Throws with the server's message when the export isn't allowed or fails. */
export async function exportFile(m: Model): Promise<ArrayBuffer> {
  const r = await workbookSheets(m)
  if (!r.ok) throw new Error(r.error)
  const { sheets, company, currency } = r.data
  try {
    return await brandedWorkbook(await excelJS(), sheets, { company, currency })
  } catch {
    const X = await xlsx()
    return X.write(toWorkbook(X, sheets), { type: "array", bookType: "xlsx" })
  }
}

/** Offer a workbook to save (inside Claude the viewer confirms it). Returns a short message for the page. */
export const offer = (filename: string, data: ArrayBuffer): Promise<string> =>
  saveFile(filename, data, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
