// Checks and rebuilds the body of POST /api/exports. The server rebuilds the model from the founder's inputs and makes
// the file itself, so the workbook and one-pager builders never ship to the browser. Every field is rebuilt from what is
// allowed: numbers are finite and clamped, strings are capped, and unknown fields are dropped.
import type { Inputs } from "../../src/lib/model"
import type { Region } from "../../src/lib/format"
import { CURRENCIES } from "../../src/lib/format"
import type { OnePagerExtra } from "../../src/lib/onepager"

export type ExportKind = "workbook" | "onepager"
export type ExportRequest = { kind: ExportKind; inputs: Inputs; region: Region; ccy: string; crowd: boolean; extra: OnePagerExtra }
type Check = { ok: true; request: ExportRequest } | { ok: false; error: string }

const BIG = 1e13 // larger than any real company's figures, small enough to keep the maths finite
const CATS = new Set(["team", "product", "marketing", "ops"])
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const num = (v: unknown, lo = -BIG, hi = BIG) => typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0
const str = (v: unknown, max: number) => typeof v === "string" ? v.slice(0, max) : ""

function inputsOf(v: Record<string, unknown>): Inputs {
  const items = Array.isArray(v.items) ? v.items.slice(0, 100).filter(isObj).map((it, i) => ({
    id: str(it.id, 40) || `i${i}`, what: str(it.what, 120), cat: (CATS.has(it.cat as string) ? it.cat : "ops") as Inputs["items"][number]["cat"],
    monthly: num(it.monthly, 0), from: Math.round(num(it.from, 0, 240)), to: Math.round(num(it.to, 0, 240)),
  })) : []
  return {
    name: str(v.name, 80) || "Untitled", blurb: str(v.blurb, 600),
    raise: num(v.raise, 0), pre: num(v.pre, 0), cash: num(v.cash), mrr: num(v.mrr, 0),
    growth: num(v.growth, -100, 1000), margin: num(v.margin, -1000, 100), costs: num(v.costs, 0), costGrowth: num(v.costGrowth, -100, 1000),
    revStart: Math.round(num(v.revStart, 0, 240)), revStartMrr: num(v.revStartMrr, 0),
    target: num(v.target, 0), window: Math.round(num(v.window, 1, 120)), pool: num(v.pool, 0, 100), buffer: Math.round(num(v.buffer, 0, 60)),
    inst: v.inst === "asa" || v.inst === "postSafe" ? v.inst : "none", iamt: num(v.iamt, 0), idisc: num(v.idisc, 0, 100), icap: num(v.icap, 0),
    s1: num(v.s1, 0, 100), s2: num(v.s2, 0, 100), items, usePlan: v.usePlan === true,
    ...(v.loan != null ? { loan: num(v.loan, 0, 1_500_000) } : {}),
    ...(v.loanMonth != null ? { loanMonth: Math.round(num(v.loanMonth, 0, 120)) } : {}),
    ...(v.ownFunds != null ? { ownFunds: num(v.ownFunds, 0) } : {}),
  }
}

function extraOf(v: unknown): OnePagerExtra {
  const e = isObj(v) ? v : {}
  const s = isObj(e.sources) ? e.sources : {}
  const cites = Array.isArray(e.cites) ? e.cites.slice(0, 20).filter(isObj)
    .map(c => ({ label: str(c.label, 200), url: str(c.url, 500) }))
    .filter(c => c.label && /^https:\/\/[^\s"'<>]+$/.test(c.url)) : undefined
  return {
    headline: str(e.headline, 200),
    sources: { typed: Math.round(num(s.typed, 0, 999)), sourced: Math.round(num(s.sourced, 0, 999)), est: Math.round(num(s.est, 0, 999)) },
    ...(cites?.length ? { cites } : {}),
    ...(typeof e.asOf === "string" ? { asOf: str(e.asOf, 40) } : {}),
  }
}

export function checkExportRequest(body: unknown): Check {
  if (!isObj(body)) return { ok: false, error: "Send a JSON object." }
  if (body.kind !== "workbook" && body.kind !== "onepager") return { ok: false, error: "Unknown export." }
  if (!isObj(body.inputs)) return { ok: false, error: "Missing the company's numbers." }
  const region = body.region === "us" || body.region === "uk" ? body.region : "eu"
  const ccy = CURRENCIES.some(c => c.code === body.ccy) ? (body.ccy as string) : "EUR"
  return { ok: true, request: { kind: body.kind, inputs: inputsOf(body.inputs), region, ccy, crowd: body.crowd === true, extra: extraOf(body.extra) } }
}
