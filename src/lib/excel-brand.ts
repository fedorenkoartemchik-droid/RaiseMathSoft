// The cash-flow workbook, dressed in the Raise Maths look: a cover sheet with the logo and the key answers, navy header
// rows, blue input cells, banded tables, red negatives, frozen headers and print setup.
// It takes the same sheet specs as before (workbook.ts), so every formula and cached value is unchanged; only the
// formatting and the cover are new. The cover is a sheet of its own so no row moves and no formula address changes.
// ExcelJS writes the file (SheetJS's free edition can't save styles or images); it is loaded from cdnjs on first use,
// integrity-checked like the other libraries (src/security/headers.ts).
import type { CellValue, SheetSpec } from "@/lib/workbook"
import { LOGO_PNG_BASE64, LOGO_SIZE } from "@/lib/brand-logo"

// Raise Maths colours (src/index.css), as ARGB for Excel
const C = {
  navy: "FF0E1A3A", ink: "FF1C2541", blue: "FF2F55F2", violet: "FF8A7FF0", mint: "FF6AD98B",
  muted: "FF5B6478", faint: "FF8A93A6", line: "FFE3E7F0", band: "FFF6F8FC", input: "FFEEF2FF", white: "FFFFFFFF", check: "FF5B6478",
}
const FONT = "Calibri"
const fill = (argb: string) => ({ type: "pattern", pattern: "solid", fgColor: { argb } }) as const
const NEG_RED = "#,##0;[Red](#,##0)"

/** Columns that are checks the Summary reads, not numbers a founder looks at: shown quieter. */
const CHECK = /below zero|Loss-making month|Covers costs from here/i
/** Sheets that are long month-by-month tables: banded rows, first column frozen. */
const TABLES = new Set(["Forecast", "Annual", "Scenarios"])

const ABOUT: Record<string, string> = {
  Summary: "The answers: how long the money lasts, when to raise, break-even.",
  Inputs: "Every assumption. Change the blue cells and the whole file recalculates.",
  Forecast: "Month by month: revenue, costs, profit and cash.",
  Annual: "The same forecast, year by year.",
  Scenarios: "Bear and bull cases, month by month.",
  "Use of funds": "Where the raise goes.",
  Round: "Pre-money, post-money and who owns what after the round.",
}

const cellOf = (cell: unknown): { v: CellValue; f?: string; z?: string } | null =>
  cell == null || cell === "" ? null : typeof cell === "object" ? (cell as { v: CellValue; f?: string; z?: string }) : { v: cell as CellValue }

function pageSetup(ws: any, company: string) {
  ws.pageSetup = { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.5, right: 0.5, top: 0.75, bottom: 0.6, header: 0.3, footer: 0.3 } }
  ws.headerFooter = {
    oddHeader: `&L&"${FONT},Bold"&11raise/maths&R&"${FONT}"&9${company.replace(/&/g, "&&")} · &A`,
    oddFooter: `&L&"${FONT}"&8Prepared with Raise Maths. Every figure comes from the forecast engine. Not financial advice.&R&"${FONT}"&8Page &P of &N`,
  }
}

/** One spec sheet → a styled worksheet. Values, formulas and number formats come straight from the spec. */
function writeSheet(wb: any, s: SheetSpec, company: string) {
  const ws = wb.addWorksheet(s.name, { views: [{ state: "frozen", xSplit: TABLES.has(s.name) && s.name !== "Annual" ? 1 : 0, ySplit: 1, showGridLines: false }] })
  ws.properties.tabColor = { argb: s.name === "Summary" ? C.blue : s.name === "Inputs" ? C.violet : C.navy }
  const width = Math.max(...s.rows.map(r => r.length), 1)
  ;(s.cols ?? []).forEach((w, i) => { ws.getColumn(i + 1).width = Math.max(w + 2, 8) })
  const header = (s.rows[0] ?? []).map(h => String(h ?? ""))
  const isTable = TABLES.has(s.name)

  s.rows.forEach((row, r) => {
    const xr = ws.getRow(r + 1)
    const nonEmpty = row.filter(c => c != null && c !== "")
    const isHeader = r === 0 || (s.name === "Use of funds" && row[0] === "Spend plan")
    const isSection = !isHeader && row.length === 1 && typeof row[0] === "string" && s.name === "Summary"
    const isNote = !isHeader && row.length === 1 && typeof row[0] === "string" && !isSection
    const isTotal = s.name === "Use of funds" && row[0] === "Total"

    for (let c = 0; c < (isHeader || isTable ? width : Math.max(row.length, 1)); c++) {
      const o = cellOf(row[c])
      const x = xr.getCell(c + 1)
      if (o) {
        x.value = o.f ? { formula: o.f, result: o.v } : o.v
        if (o.z) x.numFmt = o.z === "#,##0;(#,##0)" ? NEG_RED : o.z
      }
      const check = isTable && CHECK.test(header[c] ?? "")
      x.font = { name: FONT, size: 11, color: { argb: check ? C.faint : C.ink } }
      x.alignment = { vertical: "middle", horizontal: typeof o?.v === "number" ? "right" : "left", wrapText: false }

      if (isHeader) {
        x.font = { name: FONT, size: 11, bold: true, color: { argb: C.white } }
        x.fill = fill(check ? C.check : C.navy)
        x.alignment = { vertical: "middle", horizontal: c === 0 ? "left" : (s.name === "Summary" && c === 2) || (s.name === "Inputs" && c >= 2) ? "left" : "right", wrapText: true, indent: (s.name === "Summary" && c === 2) || (s.name === "Inputs" && c === 3) ? 2 : s.name === "Inputs" && c === 1 ? 1 : s.name === "Inputs" && c === 2 ? 1 : 0 }
        x.border = { bottom: { style: "medium", color: { argb: C.blue } } }
        continue
      }
      if (isSection) { x.font = { name: FONT, size: 12, bold: true, color: { argb: C.blue } }; continue }
      if (isNote) { x.font = { name: FONT, size: 10, italic: true, color: { argb: C.muted } }; continue }
      if (isTable && r % 2 === 0) x.fill = fill(C.band)
      if (nonEmpty.length) x.border = { bottom: { style: "thin", color: { argb: C.line } } }
      if (isTotal) { x.font = { name: FONT, size: 11, bold: true, color: { argb: C.navy } }; x.border = { top: { style: "thin", color: { argb: C.navy } }, bottom: { style: "double", color: { argb: C.navy } } } }
      // label column of the two-column sheets, and the plain-English notes beside the answers
      if (!isTable && c === 0) x.font = { name: FONT, size: 11, bold: s.name === "Summary" || s.name === "Round", color: { argb: C.ink } }
      if (s.name === "Summary" && c === 1) x.font = { name: FONT, size: 12, bold: true, color: { argb: C.navy } }
      // answers line up on the right whether they're numbers or words ("no", "never in the forecast")
      if ((s.name === "Summary" || s.name === "Round") && c === 1) x.alignment = { vertical: "middle", horizontal: "right" }
      if ((s.name === "Summary" && c === 2) || (s.name === "Inputs" && c === 3)) { x.font = { name: FONT, size: 10, color: { argb: C.muted } }; x.alignment = { vertical: "middle", horizontal: "left", wrapText: true, indent: 2 } }
      if (s.name === "Inputs" && c === 2) { x.font = { name: FONT, size: 10, color: { argb: C.faint } }; x.alignment = { vertical: "middle", horizontal: "left", indent: 1 } }
      // finance convention: inputs in blue on a tinted cell, so it's obvious what to change
      if (s.name === "Inputs" && c === 1) { x.fill = fill(C.input); x.font = { name: FONT, size: 11, bold: true, color: { argb: C.blue } }; x.alignment = { vertical: "middle", horizontal: "right", indent: 1 } }
      if (isTable && c === 0) x.alignment = { vertical: "middle", horizontal: "center" }
    }
    xr.height = isHeader ? 30 : isSection ? 26 : 20
  })
  pageSetup(ws, company)
  if (isTable) ws.pageSetup.printTitlesRow = "1:1"
}

/** The cover: logo, title, the key answers (live formulas pointing at the Summary sheet) and a map of the file. */
function cover(wb: any, specs: SheetSpec[], meta: { company: string; currency: string; date: string }) {
  const ws = wb.addWorksheet("Raise Maths", { views: [{ showGridLines: false }] })
  ws.properties.tabColor = { argb: C.mint }
  ;[3, 40, 24, 3, 62].forEach((w, i) => { ws.getColumn(i + 1).width = w })
  const img = wb.addImage({ base64: LOGO_PNG_BASE64, extension: "png" })
  ws.addImage(img, { tl: { col: 1, row: 1 }, ext: LOGO_SIZE, editAs: "absolute" })
  ws.getRow(2).height = 26; ws.getRow(3).height = 26

  const put = (r: number, c: number, v: any, font: object, extra: object = {}) => {
    const x = ws.getCell(r, c); x.value = v; x.font = { name: FONT, ...font }; x.alignment = { vertical: "middle", ...extra }; return x
  }
  // accent rule under the logo: blue, violet, mint like the mark
  ;[[2, C.blue], [3, C.violet], [5, C.mint]].forEach(([c, argb]) => { ws.getCell(5, c as number).border = { bottom: { style: "thick", color: { argb: argb as string } } } })
  ws.getCell(5, 4).border = { bottom: { style: "thick", color: { argb: C.violet } } }

  put(7, 2, "Cash-flow model", { size: 24, bold: true, color: { argb: C.navy } }); ws.getRow(7).height = 36
  put(8, 2, `${meta.company} · amounts in ${meta.currency} · ${meta.date}`, { size: 11, color: { argb: C.muted } })

  const summary = specs.find(s => s.name === "Summary")
  const round = specs.find(s => s.name === "Round")
  const find = (s: SheetSpec | undefined, label: string) => {
    const i = s?.rows.findIndex(r => r[0] === label) ?? -1
    return i < 0 || !s ? null : { addr: `'${s.name}'!$B$${i + 1}`, cell: cellOf(s.rows[i][1]) }
  }
  const KEY: [SheetSpec | undefined, string, string][] = [
    [summary, "Cash at the start", "Cash at the start (today + the raise)"],
    [summary, "Months of runway", "Months of runway"],
    [summary, "Start raising by month", "Start raising the next round by month"],
    [summary, "Break-even month", "Break-even month"],
    [summary, "Default alive?", "Default alive?"],
    [summary, "Milestone reached in month", "Milestone reached in month"],
    [summary, "Bear case: months of runway", "Bear case: months of runway"],
    [round, "Founders keep", "Founders keep after the round"],
  ]
  put(10, 2, "THE ANSWER", { size: 9, bold: true, color: { argb: C.blue } })
  let r = 11
  for (const [s, label, shown] of KEY) {
    const k = find(s, label)
    if (!k?.cell) continue
    put(r, 2, shown, { size: 11, color: { argb: C.ink } })
    const x = put(r, 3, { formula: k.addr.replace(/^'(\w+)'/, "$1"), result: k.cell.v }, { size: 13, bold: true, color: { argb: C.navy } }, { horizontal: "right" })
    if (k.cell.z) x.numFmt = k.cell.z === "#,##0;(#,##0)" ? NEG_RED : k.cell.z
    ;[2, 3].forEach(c => { ws.getCell(r, c).border = { bottom: { style: "thin", color: { argb: C.line } } } })
    ws.getRow(r).height = 22
    r++
  }

  r += 1
  put(r++, 2, "WHAT'S INSIDE", { size: 9, bold: true, color: { argb: C.blue } })
  for (const s of specs) {
    const x = put(r, 2, { text: s.name, hyperlink: `#'${s.name}'!A1` }, { size: 11, bold: true, color: { argb: C.blue }, underline: true })
    x.alignment = { vertical: "middle" }
    ws.mergeCells(r, 3, r, 5)
    put(r, 3, ABOUT[s.name] ?? "", { size: 11, color: { argb: C.ink } })
    ws.getRow(r).height = 20
    r++
  }
  r += 1
  ws.mergeCells(r, 2, r, 5)
  put(r, 2, "Change any blue cell on the Inputs sheet and every sheet recalculates. The cached numbers match the Raise Maths app.", { size: 10, italic: true, color: { argb: C.muted } }, { wrapText: true })
  ws.getRow(r).height = 30
  r += 2
  ws.mergeCells(r, 2, r, 5)
  put(r, 2, "Prepared with Raise Maths. Every figure comes from the forecast engine, not from an AI. Not financial advice.", { size: 9, color: { argb: C.faint } })
  pageSetup(ws, meta.company)
  ws.pageSetup.orientation = "portrait"
}

/** Sheet specs → a styled .xlsx (ArrayBuffer). `ExcelJS` is the library's global. */
export async function brandedWorkbook(ExcelJS: any, specs: SheetSpec[], meta: { company: string; currency: string; date?: string }): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook()
  wb.creator = "Raise Maths"
  wb.title = `${meta.company} cash-flow model`
  wb.company = "Raise Maths"
  wb.created = new Date()
  wb.calcProperties = { fullCalcOnLoad: true }
  const date = meta.date ?? new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  cover(wb, specs, { company: meta.company, currency: meta.currency, date })
  for (const s of specs) writeSheet(wb, s, meta.company)
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer
}
