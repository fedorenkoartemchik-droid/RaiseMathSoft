// Every ENISA and Neotec rule the public money planner uses, with the source it came from and the day it was last
// checked against that source. This is the one file to update each year: change a value, its source and its date.
// funding-stack.ts reads its numbers from here, and the planner prints the date and source under each section.
//
// Yearly check (ENISA updates its lines at the start of the year, Neotec's call opens in spring):
//   1. Open each source below. Prefer the official page (official: true) over a summary.
//   2. Fix any value that changed, update `checked`, and swap the source if a newer one exists.
//   3. Run `npm test`: funding-stack.test.ts checks the rules and the published Neotec example.

export type RuleSource = { name: string; url: string; official: boolean }
export type Rule = {
  /** What the rule says, shown next to the source. */
  en: string
  es: string
  source: RuleSource
  /** ISO date this rule was last checked against its source. */
  checked: string
  /** Set when the official source doesn't publish the figure itself, so we lean on a secondary one. */
  note?: { en: string; es: string }
}

const ENISA_SITE: RuleSource = { name: "ENISA", url: "https://www.enisa.es/servicios/financiacion/startups-y-pymes/", official: true }
const ENISA_LINES_PAGE: RuleSource = { name: "ENISA", url: "https://www.enisa.es/servicios/financiacion/", official: true }
const AVANTE_ENISA: RuleSource = { name: "Extremadura Avante (Sep 2025)", url: "https://www.extremaduraavante.es/wp-content/uploads/2025/09/F_ENISA-STARTUPS-Y-PYMES.pdf", official: false }
const BDE: RuleSource = { name: "Banco de España", url: "https://www.bde.es/f/webbe/GAP/Secciones/SalaPrensa/NotasInformativas/26/presbe2026-104.pdf", official: true }
const CDTI_FAQ: RuleSource = { name: "CDTI, Neotec 2026 FAQ", url: "https://www.cdti.es/sites/default/files/2026-04/faq_neotec_2026_v1.0.pdf", official: true }
const CDTI_NEWS: RuleSource = { name: "CDTI, Neotec 2026 call", url: "https://www.cdti.es/sites/default/files/2026-04/20260413_ndp_neotec_2026_1.pdf", official: true }

/** The day all rules below were last checked. */
export const RULES_CHECKED = "2026-11-26"

/** The rule values. funding-stack.ts builds its constants from these. */
export const RULE_VALUES = {
  enisa: {
    /** Startups y Pymes: €25k–€1.5M, own funds at least equal to the loan. */
    startups: { min: 25_000, max: 1_500_000, ratio: 1 },
    /** Jóvenes Emprendedores: founders under 40, company ≤ 24 months, up to €75k, own funds 50% of the loan.
     *  `listed: false`: ENISA's own list of lines no longer shows it (checked 26 Nov 2026), so the planner doesn't use it.
     *  Flip back to true if ENISA lists it again. */
    jovenes: { min: 25_000, max: 75_000, ratio: 0.5, maxAgeMonths: 24, listed: false },
    terms: { years: 7, grace: 2, fee: 0.005 },
    /** First tranche: Euribor + 4 points, or + 6 on a weaker rating. ENISA's page says only "Euribor + diferencial". */
    spread: 0.04,
    spreadWeak: 0.06,
  },
  /** 1-year Euribor, October 2026. */
  euribor: { value: 0.03239, monthEn: "October 2026", monthEs: "octubre de 2026" },
  neotec: {
    minAge: 6, maxAge: 36, minCapital: 20_000, minBudget: 175_000, maxBudget: 750_000,
    rate: 0.7, cap: 250_000, phdRate: 0.85, phdCap: 325_000, advance: 0.6, advanceCap: 150_000, training: 10_000,
    /** The 2026 call's application window. */
    window: { opens: "2026-04-14", closes: "2026-05-14" },
  },
} as const

const c = RULES_CHECKED
const RULE_LIST = {
  enisaAmount: { en: "€25k–€1.5M", es: "25.000 €–1,5 M€", source: ENISA_SITE, checked: c },
  enisaOwnFunds: { en: "Own funds ≥ loan", es: "Fondos propios ≥ préstamo", source: ENISA_SITE, checked: c },
  enisaTerms: { en: "Up to 7 years, 2 of grace, 0.5% fee", es: "Hasta 7 años, 2 de carencia, 0,5 % de comisión", source: ENISA_SITE, checked: c },
  enisaSpread: {
    en: "Euribor + 4 or + 6 points", es: "Euribor + 4 o + 6 puntos", source: AVANTE_ENISA, checked: c,
    note: { en: "ENISA doesn't publish the spread", es: "ENISA no publica el diferencial" },
  },
  enisaJovenes: {
    en: "Jóvenes Emprendedores no longer listed", es: "Jóvenes Emprendedores ya no aparece", source: ENISA_LINES_PAGE, checked: c,
  },
  euribor: { en: "Euribor 3.239%, Oct 2026", es: "Euribor 3,239 %, oct. 2026", source: BDE, checked: c },
  neotecEligibility: { en: "6 months–3 years old, €20k capital", es: "De 6 meses a 3 años, 20.000 € de capital", source: CDTI_FAQ, checked: c },
  neotecBudget: { en: "Budget €175k–€750k", es: "Presupuesto de 175.000 € a 750.000 €", source: CDTI_FAQ, checked: c },
  neotecGrant: { en: "70% up to €250k, 85% up to €325k with a PhD", es: "70 % hasta 250.000 €, 85 % hasta 325.000 € con un doctor", source: CDTI_FAQ, checked: c },
  neotecAdvance: { en: "Advance 60%, up to €150k", es: "Anticipo del 60 %, hasta 150.000 €", source: CDTI_FAQ, checked: c },
  neotecCall: { en: "2026 call: 14 Apr–14 May 2026", es: "Convocatoria 2026: del 14 de abril al 14 de mayo", source: CDTI_NEWS, checked: c },
} satisfies Record<string, Rule>
export type RuleId = keyof typeof RULE_LIST
/** Each rule shown in the planner, with its source and check date. */
export const RULES: Record<RuleId, Rule> = RULE_LIST

/** "26 Nov 2026" / "26 nov 2026". */
export function checkedLabel(iso: string, es: boolean) {
  const [y, m, d] = iso.split("-").map(Number)
  const en = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  const sp = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
  return `${d} ${(es ? sp : en)[m - 1]} ${y}`
}
