// How Spanish tech companies actually perform, year by year after founding, by sector. Aggregated from SABI
// (Bureau van Dijk / Informa), data update n° 3270 of 6 Nov 2026.
// Only aggregates live here: no company names, no NIFs, no row with fewer than 25 companies. The raw export stays private.
//
// Who is in it: 6,483 active Spanish companies, CNAE 2009 primary code 62, 63 or 72, founded 2015 or later,
// with at least €50,000 revenue in their last filed year.
// "Raised" = at least €250,000 of new equity in the last five filed years (equity change minus that year's profit),
// a proxy for a funding round: 935 companies, median raised €949,437.
// Money in euros. ebitda / revenue are [p10, p25, median, p75, p90]; profitable = share with EBITDA above zero.
// Revenue comes from one filed year per company (three years before its latest), so it has fewer companies (nRev).
// Survivorship: companies that closed or never reached €50k revenue are not in it, so the real picture is harsher.
//
// The rows themselves (per sector, cohort and age) are in src/lib/spain-data.ts and reach the browser only for Pro users,
// through GET /api/benchmarks (src/lib/paid.ts). This file keeps what the free site may show: the totals and the sector list.

import type { SpainCohort, SpainData, SpainRow, SpainSector, SpainSectorId } from "./spain-types"
export type { SpainCohort, SpainData, SpainRow, SpainSector, SpainSectorId }

export const SPAIN_META = {
  companies: 6483, raisedCompanies: 935,
  raisedMedian: 949437, raisedP25: 432000, raisedP75: 2600097,
  source: "SABI (Bureau van Dijk / Informa), update n° 3270, 6 Nov 2026",
}

/** What each sector is and how many companies are in it: public, so the free site can describe what Pro unlocks. */
export const SPAIN_SECTOR_INFO: Record<SpainSectorId, Omit<SpainSector, SpainCohort>> = {
  all: { label: "All tech", cnae: "CNAE 62, 63, 72", companies: 6483, raisedCompanies: 935, raisedMedian: 949437 },
  software: { label: "Software", cnae: "CNAE 6201: software development", companies: 1893, raisedCompanies: 257, raisedMedian: 863000 },
  itservices: { label: "IT services", cnae: "CNAE 6202, 6203, 6209: IT consulting and services", companies: 3453, raisedCompanies: 402, raisedMedian: 865075 },
  platforms: { label: "Online platforms and data", cnae: "CNAE 63: web portals, data processing, hosting", companies: 572, raisedCompanies: 78, raisedMedian: 1434217 },
  biotech: { label: "Biotech R&D", cnae: "CNAE 7211: biotech research", companies: 215, raisedCompanies: 111, raisedMedian: 1028779 },
  engineering: { label: "Engineering and science R&D", cnae: "CNAE 7219, 7220: deeptech, hardware, energy research", companies: 350, raisedCompanies: 87, raisedMedian: 1034906 },
}

/** The app's industries (benchmarks.ts INDUSTRIES) → the Spanish sector whose CNAE codes they're filed under. */
export const INDUSTRY_TO_SPAIN: Record<string, SpainSectorId> = {
  all: "all", saas: "software", ai: "software", fintech: "software", edtech: "software", healthtech: "software",
  consumer: "platforms", ecommerce: "platforms", gaming: "software",
  biotech: "biotech", medical_devices: "engineering", hardware: "engineering", energy: "engineering",
}
export const spainSectorFor = (industry: string): SpainSectorId => INDUSTRY_TO_SPAIN[industry] ?? "all"

const P = [0.1, 0.25, 0.5, 0.75, 0.9]

/** Where a value sits among peers, 0–1, read off the five stored percentiles (linear in between, clamped at the ends). */
export function percentile(v: number, q: number[]): number {
  if (v <= q[0]) return 0.05 // below p10: we only know it's in the bottom tenth
  for (let i = 1; i < q.length; i++) if (v <= q[i]) return q[i] === q[i - 1] ? P[i] : P[i - 1] + (P[i] - P[i - 1]) * (v - q[i - 1]) / (q[i] - q[i - 1])
  return 0.95
}

/** The peer row for a company of this age in this sector. If the sector has too few companies at that age, the
 *  all-tech row for the same age stands in, and `fallback` says so. */
export function spainPeers(data: SpainData, cohort: SpainCohort, age: number, sector: SpainSectorId = "all"): SpainRow & { fallback: boolean } {
  const pick = (rows: SpainRow[]) => rows.find(r => r.age === age)
  const own = pick(data[sector][cohort])
  if (own) return { ...own, fallback: false }
  const all = data.all[cohort]
  const row = pick(all) ?? (age < all[0].age ? all[0] : all[all.length - 1])
  return { ...row, fallback: sector !== "all" }
}

/** First age at which most of the cohort has positive EBITDA, or null if it never gets there in the data. */
export const breakEvenAge = (data: SpainData, cohort: SpainCohort, sector: SpainSectorId = "all") => data[sector][cohort].find(r => r.profitable >= 0.5)?.age ?? null
