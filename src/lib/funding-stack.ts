// Spain's two biggest sources of non-dilutive early money, ENISA participative loans and CDTI Neotec grants, combined
// with an equity round. Every rule value comes from funding-rules.ts, with its source and check date; funding-stack.test.ts
// checks the rules and the published Neotec 2025 example.

/** ENISA's 2026 lines. Values, sources and check dates live in funding-rules.ts. `listed`: whether ENISA's own list
 *  of lines still shows it; the planner only picks a listed line. `ratio`: own funds per euro lent. */
import { tr } from "./lang"
import { RULE_VALUES as R } from "./funding-rules"

export const ENISA_LINES = {
  jovenes: { name: "Jóvenes Emprendedores", ...R.enisa.jovenes },
  startups: { name: "Startups y Pymes", ...R.enisa.startups, maxAgeMonths: Infinity, listed: true },
} as const
export type EnisaLine = keyof typeof ENISA_LINES

/** Loan terms: first tranche Euribor + 4 points, or + 6 on a weaker rating; up to 7 years, 2 of them without
 *  repaying principal, 0.5% opening fee. */
export const ENISA_TERMS = { ...R.enisa.terms, spread: R.enisa.spread, spreadWeak: R.enisa.spreadWeak }
/** 1-year Euribor, October 2026 (Banco de España). */
export const EURIBOR_OCT_2026 = R.euribor.value

/** Neotec 2026: companies 6 months to 3 years old, share capital ≥ €20,000, project budget €175k–€750k, grant up to
 *  70% capped at €250k (85% and €325k with a PhD hire). Up to 60% as an advance, capped at €150k. Up to €10k of
 *  training on top. */
export const NEOTEC = R.neotec

/** The most a line will lend on the own funds a company has. */
export function enisaMax(line: EnisaLine, ownFunds: number) {
  const l = ENISA_LINES[line]
  const byFunds = Math.max(0, ownFunds) / l.ratio
  const amount = Math.min(l.max, byFunds)
  return { amount: amount >= l.min ? amount : 0, byFunds, capped: byFunds >= l.max, toFull: Math.max(0, l.max * l.ratio - Math.max(0, ownFunds)) }
}

/** The line that lends most once the round is in: Jóvenes only while ENISA lists it, for founders under 40 and companies ≤ 24 months old. */
export function bestLine(o: { young: boolean; ageMonths: number; ownFunds: number }): EnisaLine {
  const canYoung = ENISA_LINES.jovenes.listed && o.young && o.ageMonths <= ENISA_LINES.jovenes.maxAgeMonths
  if (!canYoung) return "startups"
  return enisaMax("jovenes", o.ownFunds).amount >= enisaMax("startups", o.ownFunds).amount ? "jovenes" : "startups"
}

/** First-tranche interest a year, and the opening fee, for a loan of `amount`. */
export function enisaCost(amount: number, euribor = EURIBOR_OCT_2026) {
  const rate = euribor + ENISA_TERMS.spread
  return { rate, yearly: amount * rate, fee: amount * ENISA_TERMS.fee }
}

/** Neotec grant for a project budget: eligibility, grant, advance. `training` adds funded training (≤ €10k). */
export function neotecGrant(o: { ageMonths: number; capital: number; tech: boolean; budget: number; phd: boolean; training?: number }) {
  const why: string[] = []
  if (!o.tech) why.push(tr("Neotec is for technology-based companies with an R&D-heavy project.", "Neotec es para empresas de base tecnológica con un proyecto de I+D."))
  if (o.ageMonths < NEOTEC.minAge || o.ageMonths > NEOTEC.maxAge) why.push(tr("The company must be between 6 months and 3 years old.", "La empresa debe tener entre 6 meses y 3 años."))
  if (o.capital < NEOTEC.minCapital) why.push(tr("Share capital must be at least €20,000.", "El capital social debe ser de al menos 20.000 €."))
  if (o.budget < NEOTEC.minBudget) why.push(tr("The project budget must be at least €175,000.", "El presupuesto del proyecto debe ser de al menos 175.000 €."))
  const eligible = why.length === 0
  const base = Math.min(o.budget, NEOTEC.maxBudget)
  const grant = eligible ? Math.min(base * (o.phd ? NEOTEC.phdRate : NEOTEC.rate), o.phd ? NEOTEC.phdCap : NEOTEC.cap) : 0
  const training = eligible ? Math.min(o.training ?? 0, NEOTEC.training) : 0
  return { eligible, why, grant, training, total: grant + training, advance: Math.min(grant * NEOTEC.advance, NEOTEC.advanceCap), coFund: eligible ? base - grant : 0 }
}

/** Equity plus the ENISA loan it unlocks plus Neotec, and what the same money would cost if it were all equity. */
export function fundingStack(o: { equity: number; pre: number; ownFunds: number; line: EnisaLine; neotec: number }) {
  const before = enisaMax(o.line, o.ownFunds)
  const after = enisaMax(o.line, o.ownFunds + o.equity)
  const total = o.equity + after.amount + o.neotec
  const dil = (raise: number) => (o.pre + raise > 0 ? raise / (o.pre + raise) : 0)
  return { before, after, total, dilution: dil(o.equity), allEquity: dil(total), saved: dil(total) - dil(o.equity) }
}
