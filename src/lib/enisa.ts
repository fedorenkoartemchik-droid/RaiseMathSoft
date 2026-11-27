// ENISA participative loans (Spain): debt that needs no shares and no personal guarantees, sized against own funds.
// Rules from ENISA's "Startups y pymes" line page, checked 13 Nov 2026:
//   https://www.enisa.es/servicios/financiacion/startups-y-pymes/
//   €25,000–€1,500,000 · own funds at least equal to the loan · up to 7 years · up to 2 years' grace on principal ·
//   quarterly principal repayments · 0.5% opening fee · two variable interest tranches (Euribor + spread, and a tranche
//   tied to the company's profitability) · loans over €300,000 need audited accounts · no dividends or capital cuts
//   without ENISA's say-so · SMEs incorporated in Spain, any sector except real estate and finance.
// ENISA's page doesn't publish the spread. Extremadura Avante's Sep 2025 summary of this line gives Euribor + 4%, or
// + 6% on a weaker rating (https://www.extremaduraavante.es/wp-content/uploads/2025/09/F_ENISA-STARTUPS-Y-PYMES.pdf),
// so the forecast uses + 4%; and
// 12-month Euribor averaged 3.239% in October 2026 (https://www.euribor.com.es/valores/historico/2026). The second,
// profit-linked tranche (capped at 4.5–6.5% by rating) only applies once the company is profitable, so it is
// left out of the cash forecast and shown as a note instead.

export const ENISA = {
  min: 25_000,
  max: 1_500_000,
  auditAbove: 300_000,
  fee: 0.005,
  graceMonths: 24,
  termMonths: 84,
  euribor: 0.03239,
  spread: 0.04,
  /** Months from the round closing to the loan landing. ENISA doesn't publish a timeline: an assumption to change. */
  defaultMonth: 3,
  src: {
    rules: "https://www.enisa.es/servicios/financiacion/startups-y-pymes/",
    spread: "https://www.extremaduraavante.es/wp-content/uploads/2025/09/F_ENISA-STARTUPS-Y-PYMES.pdf",
    euribor: "https://www.euribor.com.es/valores/historico/2026",
  },
} as const

export const enisaRate = () => ENISA.euribor + ENISA.spread

export type LoanSchedule = {
  flows: number[]          // cash in (+) or out (−) for each month index 0..H-1, added to the cash balance that month
  received: number         // amount after the opening fee
  fee: number
  interest: number         // first-tranche interest paid within the horizon
  repayFrom: number        // 1-based month of the first principal repayment
  repayTo: number          // 1-based month of the last
  quarterly: number        // each principal repayment
}

/** Month-by-month cash of an ENISA loan landing in month index `month`. Interest is charged monthly on what's still
 *  owed (a close stand-in for ENISA's quarterly settlement); principal is repaid in equal quarterly instalments
 *  after the grace period, ending at the term. */
export function enisaSchedule(amount: number, month: number, horizon = 120, rate = enisaRate()): LoanSchedule {
  const flows = Array<number>(horizon).fill(0)
  const fee = amount * ENISA.fee
  const payments = Math.max(1, Math.round((ENISA.termMonths - ENISA.graceMonths) / 3))
  const quarterly = amount / payments
  let owed = amount, interest = 0, paid = 0
  for (let m = 0; m < horizon; m++) {
    const k = m - month // months since the loan landed
    if (k === 0) flows[m] += amount - fee
    if (k > 0 && owed > 0) {
      const i = owed * rate / 12
      flows[m] -= i; interest += i
      if (k > ENISA.graceMonths && (k - ENISA.graceMonths) % 3 === 0 && paid < payments) {
        flows[m] -= quarterly; owed -= quarterly; paid++
      }
    }
  }
  return {
    flows, received: amount - fee, fee, interest, quarterly,
    repayFrom: month + ENISA.graceMonths + 3 + 1,
    repayTo: month + ENISA.graceMonths + payments * 3 + 1,
  }
}

/** What stops this loan, in plain words. Own funds after the round = own funds today + the equity raised. */
export function enisaProblems(amount: number, ownFundsAfter: number): string[] {
  const out: string[] = []
  if (amount < ENISA.min) out.push(`ENISA lends from €25,000.`)
  if (amount > ENISA.max) out.push(`ENISA lends up to €1.5M.`)
  if (amount > ownFundsAfter) out.push(`Own funds after the round (€${Math.round(ownFundsAfter).toLocaleString("en-GB")}) must be at least the loan.`)
  return out
}

/** The largest loan the rules allow for these own funds. */
export const enisaMax = (ownFundsAfter: number) => Math.max(0, Math.min(ENISA.max, Math.floor(ownFundsAfter / 1000) * 1000))
