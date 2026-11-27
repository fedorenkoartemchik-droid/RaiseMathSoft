// Reads and checks the body of POST /api/funding-leads. Nothing here touches the database.
import { LEAD_CONSENT_VERSION } from "../../src/lib/lead-consent"

export const LEAD_MAX_BYTES = 4096
export type LeadInputs = { ageMonths: number; capital: number; ownFunds: number; equity: number; pre: number; budget: number; young: boolean; tech: boolean; phd: boolean }
export type LeadRequest = { name: string; email: string; company: string; lang: "en" | "es"; inputs: LeadInputs }
export type LeadParse = { ok: true; lead: LeadRequest } | { ok: false; status: number; error: string; silent?: boolean }

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/
// letters, digits, spaces and everyday punctuation; no control characters or angle brackets
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "")
const money = (v: unknown, min = 0) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= 1e9 ? Math.round(v) : null)

export function parseLead(raw: string): LeadParse {
  if (new TextEncoder().encode(raw).length > LEAD_MAX_BYTES) return { ok: false, status: 413, error: "That's too long." }
  let b: Record<string, unknown>
  try { b = JSON.parse(raw); if (!b || typeof b !== "object" || Array.isArray(b)) throw 0 } catch { return { ok: false, status: 400, error: "Couldn't read the form." } }
  // "website" is a field people never see; only scripts fill it. Answer as if it worked and store nothing.
  if (typeof b.website === "string" && b.website) return { ok: false, status: 200, error: "", silent: true }
  if (b.consent !== true || b.consentVersion !== LEAD_CONSENT_VERSION) return { ok: false, status: 400, error: "Tick the box to agree before sending." }
  const name = clean(b.name, 80), email = clean(b.email, 160).toLowerCase(), company = clean(b.company, 120)
  if (name.length < 2) return { ok: false, status: 400, error: "Add your name." }
  if (!EMAIL.test(email)) return { ok: false, status: 400, error: "That email doesn't look right." }
  if (company.length < 2) return { ok: false, status: 400, error: "Add your company's name." }
  const i = (b.inputs && typeof b.inputs === "object" ? b.inputs : {}) as Record<string, unknown>
  const ageMonths = money(i.ageMonths), capital = money(i.capital), ownFunds = money(i.ownFunds, -1e9), equity = money(i.equity), pre = money(i.pre), budget = money(i.budget)
  if (ageMonths === null || ageMonths > 1200 || capital === null || ownFunds === null || equity === null || pre === null || budget === null) return { ok: false, status: 400, error: "The planner numbers didn't come through. Reload and try again." }
  return { ok: true, lead: { name, email, company, lang: b.lang === "es" ? "es" : "en", inputs: { ageMonths, capital, ownFunds, equity, pre, budget, young: i.young === true, tech: i.tech === true, phd: i.phd === true } } }
}
