// The cash-flow forecast as a spreadsheet: every sheet, cell by cell, with live formulas that reproduce the engine
// (src/lib/forecast.ts) and the engine's own results cached in each cell, so the file shows the app's numbers even
// before a spreadsheet recalculates. Pure (no SheetJS, no DOM): tests check it, and any caller can reuse it.
// sheets.ts turns it into an .xlsx file. Formulas use only functions that Excel 2007+, LibreOffice, Numbers and
// Google Sheets read without "_xlfn." prefixes.
import type { Model } from "./model"
import { SCENARIOS, type Row } from "./forecast"

export type CellValue = string | number
export type Cell = CellValue | null | { v: CellValue; f?: string; z?: string }
export type SheetSpec = { name: string; rows: Cell[][]; cols?: number[] }

const MONEY = "#,##0", LEDGER = "#,##0;(#,##0)", PCT = "0.0%", MULT = "0.00"
// what a result cell says when the engine's answer is "never" (Infinity)
const NEVER = "never in the forecast", WHOLE = "lasts the whole forecast", NOT_IN = "not in the forecast"
const NOT_REACHED = "not reached in the forecast", NO_DEADLINE = "no deadline in the forecast"
const or = (n: number, text: string): CellValue => (isFinite(n) ? n : text)

/** Zero-based row and column → "A1" address. */
export function a1(r: number, c: number): string {
  let col = "", n = c + 1
  while (n > 0) { const k = (n - 1) % 26; col = String.fromCharCode(65 + k) + col; n = Math.floor((n - 1) / 26) }
  return `${col}${r + 1}`
}

type Key = "company" | "currency" | "raise" | "pre" | "cash" | "mrr" | "growth" | "margin" | "costs" | "costGrowth"
  | "revStart" | "revStartMrr" | "target" | "window" | "pool" | "bearG" | "bearC" | "bullG" | "bullC" | "loan" | "loanMonth"
type Refs = Record<Key, string>

/** The Inputs sheet, and the absolute address of each input for the formulas. Values are the plan the engine ran on. */
function inputs(m: Model): { sheet: SheetSpec; ref: Refs } {
  const p = m.plan, planned = !!p.costAt
  const list: [Key, string, CellValue, string][] = [
    ["company", "Company", m.name, ""],
    ["currency", "Currency", m.ccy, ""],
    ["raise", "Raise", p.raise, "money"],
    ["pre", "Pre-money valuation", m.pre, "money"],
    ["cash", "Cash today", p.cash, "money"],
    ["mrr", "Monthly revenue today", p.mrr, "money"],
    ["growth", "Revenue growth per month", p.growth, "%"],
    ["margin", "Gross margin", p.margin, "%"],
    ["costs", planned ? "Monthly costs in month 1 (from the spend plan)" : "Monthly costs today", p.costs, "money"],
    ["costGrowth", planned ? "Cost growth per month (unused: the spend plan sets costs)" : "Cost growth per month", p.costGrowth, "%"],
    ["revStart", "Revenue starts in month", p.revStart, "months"],
    ["revStartMrr", "Revenue in the first paid month", p.revStartMrr, "money"],
    ["target", "Milestone: monthly revenue", p.target, "money"],
    ["window", "Months to close the next round", p.window, "months"],
    ["pool", "Option pool after the round", m.pool / 100, "%"],
    ["bearG", "Bear case: growth multiplier", SCENARIOS.bear.growthX, "×"],
    ["bearC", "Bear case: cost multiplier", SCENARIOS.bear.costX, "×"],
    ["bullG", "Bull case: growth multiplier", SCENARIOS.bull.growthX, "×"],
    ["bullC", "Bull case: cost multiplier", SCENARIOS.bull.costX, "×"],
  ]
  // the ENISA loan goes last, so no other input's address moves; its cash is a schedule on the Forecast sheet (column K)
  if (m.enisa.amount > 0) list.push(["loan", "ENISA loan (Spain)", m.enisa.amount, "money"], ["loanMonth", "ENISA loan lands in month", m.enisa.month, "months"])
  const fmt: Record<string, string> = { money: MONEY, "%": PCT, "×": MULT }
  const ref = Object.fromEntries(list.map(([k], i) => [k, `Inputs!$B$${i + 2}`])) as Refs
  const rows: Cell[][] = [["Input", "Value", "Unit", "Notes"], ...list.map(([, label, v, unit], i): Cell[] => [
    label, typeof v === "number" && fmt[unit] ? { v, z: fmt[unit] } : v, unit,
    i === 0 ? "Change any value in column B and every other sheet recalculates." : planned && i === 8 ? "Costs come from the spend plan, month by month (see Use of funds)."
      : list[i][0] === "loan" ? "Fixed schedule in Forecast column K: the loan less a 0.5% fee, interest, then quarterly repayments. Not recalculated from this cell." : null,
  ])]
  return { sheet: { name: "Inputs", rows, cols: [52, 16, 8, 64] }, ref }
}

/** Monthly revenue in row r of a sheet whose column A is the month number; gx scales growth for a scenario. */
const revenueF = (ref: Refs, r: number, gx?: string) => {
  const g = gx ? `${ref.growth}*${gx}` : ref.growth
  return `IF(${ref.revStart}>0,IF(A${r}-1<${ref.revStart},0,${ref.revStartMrr}*(1+${g})^(A${r}-1-${ref.revStart})),${ref.mrr}*(1+${g})^(A${r}-1))`
}

/** The base case month by month. Columns H–J are checks the Summary sheet reads. */
function forecast(m: Model, ref: Refs): SheetSpec {
  const rows = m.base.rows, last = rows.length + 1, planned = !!m.plan.costAt
  const lastLoss = rows.reduce((a, w) => (w.net < 0 ? w.month : a), 0)
  const loan = rows.some(w => w.loan !== 0)
  const out: Cell[][] = [["Month", "Revenue", "Costs", "Gross profit", "Net", "Cash", "Milestone hit?", "Cash below zero", "Loss-making month", "Covers costs from here", ...(loan ? ["ENISA loan cash"] : [])]]
  rows.forEach((w, i) => {
    const r = i + 2
    out.push([
      w.month,
      { v: w.mrr, f: revenueF(ref, r), z: MONEY },
      planned ? { v: w.costs, z: MONEY } : { v: w.costs, f: `${ref.costs}*(1+${ref.costGrowth})^(A${r}-1)`, z: MONEY },
      { v: w.gross, f: `B${r}*${ref.margin}`, z: MONEY },
      { v: w.net, f: `D${r}-C${r}`, z: LEDGER },
      { v: w.cash, f: (i === 0 ? `${ref.cash}+${ref.raise}+E${r}` : `F${r - 1}+E${r}`) + (loan ? `+K${r}` : ""), z: LEDGER },
      { v: m.plan.target > 0 && w.mrr >= m.plan.target ? "yes" : "", f: `IF(AND(${ref.target}>0,B${r}>=${ref.target}),"yes","")` },
      { v: w.cash < 0 ? 1 : 0, f: `IF(F${r}<0,1,0)` },
      { v: w.net < 0 ? w.month : 0, f: `IF(E${r}<0,A${r},0)` },
      { v: w.month > lastLoss && w.mrr > 0 ? 1 : 0, f: `IF(AND(A${r}>MAX($I$2:$I$${last}),B${r}>0),1,0)` },
      ...(loan ? [{ v: w.loan, z: LEDGER }] : []),
    ])
  })
  return { name: "Forecast", rows: out, cols: [7, 13, 13, 13, 13, 14, 14, 15, 17, 21, ...(loan ? [16] : [])] }
}

/** Calendar years of the forecast: totals of the monthly rows, and the cash left at each year end. */
function annual(m: Model): SheetSpec {
  const rows = m.base.rows, out: Cell[][] = [["Year", "Months", "Revenue", "Costs", "Gross profit", "Net", "Cash at year end"]]
  for (let y = 0; y * 12 < rows.length; y++) {
    const yr = rows.slice(y * 12, y * 12 + 12), from = y * 12 + 2, to = from + yr.length - 1
    const total = (k: "mrr" | "costs" | "gross" | "net", col: string, z: string): Cell => ({ v: yr.reduce((a, w) => a + w[k], 0), f: `SUM(Forecast!${col}${from}:${col}${to})`, z })
    out.push([y + 1, `${yr[0].month}–${yr[yr.length - 1].month}`, total("mrr", "B", MONEY), total("costs", "C", MONEY), total("gross", "D", MONEY),
      total("net", "E", LEDGER), { v: yr[yr.length - 1].cash, f: `Forecast!F${to}`, z: LEDGER }])
  }
  return { name: "Annual", rows: out, cols: [6, 9, 14, 14, 14, 14, 16] }
}

/** Bear and bull cases: growth and costs scaled by the multipliers on the Inputs sheet. */
function scenarioSheet(m: Model, ref: Refs): SheetSpec {
  const bear = m.sc.bear.rows, bull = m.sc.bull.rows, loan = m.base.rows.some(w => w.loan !== 0)
  const out: Cell[][] = [["Month", "Bear revenue", "Bear costs", "Bear net", "Bear cash", "Bull revenue", "Bull costs", "Bull net", "Bull cash", "Bear cash below zero", "Bull cash below zero"]]
  bear.forEach((b, i) => {
    const r = i + 2
    const side = (w: Row, gx: string, cx: string, [rev, cost, net, cash]: string[]): Cell[] => [
      { v: w.mrr, f: revenueF(ref, r, gx), z: MONEY },
      { v: w.costs, f: `Forecast!C${r}*${cx}`, z: MONEY },
      { v: w.net, f: `${rev}${r}*${ref.margin}-${cost}${r}`, z: LEDGER },
      { v: w.cash, f: (i === 0 ? `${ref.cash}+${ref.raise}+${net}${r}` : `${cash}${r - 1}+${net}${r}`) + (loan ? `+Forecast!K${r}` : ""), z: LEDGER },
    ]
    out.push([b.month, ...side(b, ref.bearG, ref.bearC, ["B", "C", "D", "E"]), ...side(bull[i], ref.bullG, ref.bullC, ["F", "G", "H", "I"]),
      { v: b.cash < 0 ? 1 : 0, f: `IF(E${r}<0,1,0)` }, { v: bull[i].cash < 0 ? 1 : 0, f: `IF(I${r}<0,1,0)` }])
  })
  return { name: "Scenarios", rows: out, cols: [7, 13, 13, 13, 14, 13, 13, 13, 14, 20, 20] }
}

/** The answers the app gives, as formulas over the Forecast and Scenarios sheets. */
function summary(m: Model, ref: Refs): SheetSpec {
  const b = m.base, last = b.rows.length + 1
  const F = (c: string) => `Forecast!$${c}$2:$${c}$${last}`, S = (c: string) => `Scenarios!$${c}$2:$${c}$${last}`
  const rows: Cell[][] = [["", "Value", "How it's worked out"]]
  const put = (label: string, cell: Cell, note = "") => { rows.push([label, cell, note]); return `B${rows.length}` }
  const section = (title: string) => { rows.push([], [title]) }
  put("Company", m.name)
  put("Amounts in", m.ccyName)
  put("Months in the forecast", b.rows.length, "48, or up to 120 when the cash outlasts 48 months without break-even")
  const start = put("Cash at the start", { v: m.plan.cash + m.plan.raise, f: `${ref.cash}+${ref.raise}`, z: MONEY }, "Cash today plus the raise, which lands in month 0")
  section("Base case")
  const co = put("Cash runs out in month", { v: or(b.cashOut, NEVER), f: `IFERROR(MATCH(1,${F("H")},0),"${NEVER}")` }, "First month the cash balance goes below zero")
  put("Months of runway", { v: isFinite(b.cashOut) ? b.cashOut - 1 : WHOLE, f: `IF(ISNUMBER(${co}),${co}-1,"${WHOLE}")` }, "Full months the money lasts")
  put("Start raising by month", { v: or(b.raiseBy, NO_DEADLINE), f: `IF(ISNUMBER(${co}),MAX(0,${co}-${ref.window}),"${NO_DEADLINE}")` }, "Cash-out month minus the months it takes to close the next round")
  const be = put("Break-even month", { v: or(b.breakeven, NOT_IN), f: `IFERROR(MATCH(1,${F("J")},0),"${NOT_IN}")` }, "First month from which revenue covers costs for the rest of the forecast")
  put("Default alive?", { v: b.defaultAlive ? "yes" : "no", f: `IF(ISNUMBER(${be}),IF(ISNUMBER(${co}),IF(${be}<${co},"yes","no"),"yes"),"no")` }, "Break-even comes before the cash runs out (Paul Graham)")
  put("Lowest cash", { v: b.trough.cash, f: `MIN(${start},MIN(${F("F")}))`, z: LEDGER })
  put("Lowest cash in month", { v: b.trough.month, f: `IF(MIN(${F("F")})<${start},MATCH(MIN(${F("F")}),${F("F")},0),0)` }, "0 = today, before any month is spent")
  put("Milestone reached in month", { v: or(b.targetHit, NOT_REACHED), f: `IFERROR(MATCH("yes",${F("G")},0),"${NOT_REACHED}")` }, "First month revenue reaches the milestone on the Inputs sheet")
  section("Scenarios")
  for (const [k, col] of [["bear", "J"], ["bull", "K"]] as const) {
    const r = m.sc[k]
    put(`${r.label} case: months of runway`, { v: isFinite(r.cashOut) ? r.cashOut - 1 : WHOLE, f: `IFERROR(MATCH(1,${S(col)},0)-1,"${WHOLE}")` }, `${SCENARIOS[k].note}. The multipliers are on the Inputs sheet.`)
  }
  return { name: "Summary", rows, cols: [36, 26, 84] }
}

function useOfFunds(m: Model): SheetSpec {
  const f = m.funds, x = m.inputs
  const rows: Cell[][] = [["Where it goes", "Share of raise", "Amount"],
    ...f.rows.map((r): Cell[] => [r.label, { v: r.pct / 100, z: PCT }, { v: Math.round(r.amt), z: MONEY }]),
    ["Total", { v: m.raise > 0 ? 1 : 0, z: PCT }, { v: Math.round(m.raise), z: MONEY }]]
  if (f.mode === "plan" && x.items.length) {
    rows.push([], ["Spend plan", "Type", "Per month", "From month", "To month (0 = no end)"], ["Today's spend", "today", x.costs, 1, 0],
      ...x.items.map((i): Cell[] => [i.what, i.cat, i.monthly, i.from, i.to]), [], [`Measured over ${f.months} months (${f.why}).`])
  }
  return { name: "Use of funds", rows, cols: [36, 16, 14, 12, 20] }
}

function round(m: Model): SheetSpec {
  return { name: "Round", cols: [32, 16], rows: [["", "Value"],
    ["Pre-money", { v: m.pre, z: MONEY }], ["Raise", { v: m.raise, z: MONEY }], ["Post-money", { v: m.pre + m.raise, f: "B2+B3", z: MONEY }],
    ["New investors own", { v: m.pr.newInvestorPct, z: PCT }], ["Founders keep", { v: m.pr.founderPct, z: PCT }], ["Option pool after the round", { v: m.poolAfter, z: PCT }],
    [], ["Ownership comes from the app's cap table, including any SAFE or ASA that converts in this round."]] }
}

/** Every sheet of the cash-flow workbook for a model, in order: Summary, Inputs, Forecast, Annual, Scenarios, Use of funds, Round. */
export function cashFlowWorkbook(m: Model): SheetSpec[] {
  const { sheet, ref } = inputs(m)
  return [summary(m, ref), sheet, forecast(m, ref), annual(m), scenarioSheet(m, ref), useOfFunds(m), round(m)]
}
