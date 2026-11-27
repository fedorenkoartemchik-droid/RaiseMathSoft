// Sorting and filtering the real-company library so a founder sees a handful, not all of them at once.
// Pure functions: the Real cases screen and its tests both use them.
import type { Preset } from "@/lib/model"
import type { Stage } from "@/lib/benchmarks"
import type { Group } from "@/lib/real-cases"

/** Where a company's money stood at the time of its numbers. "covers" = gross profit (revenue × margin) pays the monthly costs. */
export type Money = "pre" | "revenue" | "covers"

export function moneyOf(p: Pick<Preset, "inputs">): Money {
  const { mrr, margin, costs } = p.inputs
  if (!(mrr > 0)) return "pre"
  return mrr * (margin / 100) >= costs ? "covers" : "revenue"
}

/** The neutral badge letter: the first letter or digit of the name. Never a company's logo. */
export function initialOf(name: string): string {
  const m = name.match(/[\p{L}\p{N}]/u)
  return m ? m[0].toUpperCase() : "?"
}

export type Filters = { group: Group | "all"; stage: Stage | "all"; money: Money | "all" }
export const NO_FILTERS: Filters = { group: "all", stage: "all", money: "all" }

const GROUP_OF: Record<string, Group> = { saas: "saas", ai: "saas", fintech: "fintech", healthtech: "health", biotech: "health", medical_devices: "health", hardware: "hardware", energy: "hardware" }
/** The library group that stands in for a picker industry (e.g. ai → SaaS and AI). Unknown industries fall back to consumer. */
export const groupForIndustry = (industry: string): Group => GROUP_OF[industry] ?? "consumer"

type Entry = [string, Preset]
const byScore = (a: Entry, b: Entry) => (b[1].score ?? 0) - (a[1].score ?? 0) || a[1].inputs.name.localeCompare(b[1].inputs.name)

export function filterCases(entries: Entry[], f: Filters): Entry[] {
  return entries.filter(([, p]) =>
    (f.group === "all" || p.group === f.group) &&
    (f.stage === "all" || p.stage === f.stage) &&
    (f.money === "all" || moneyOf(p) === f.money)
  ).sort(byScore)
}

/** The companies most like the founder's: same industry, then same library group, same stage, same money position. Best-sourced breaks ties. */
export function closestCases(entries: Entry[], me: { industry: string; stage: Stage; inputs: Preset["inputs"]; group?: Group }, n = 6, exclude?: string): Entry[] {
  const myGroup = me.group ?? groupForIndustry(me.industry), myMoney = moneyOf({ inputs: me.inputs })
  const fit = ([, p]: Entry) =>
    (p.industry === me.industry ? 4 : 0) + (p.group === myGroup ? 3 : 0) + (p.stage === me.stage ? 2 : 0) + (moneyOf(p) === myMoney ? 1 : 0)
  return entries.filter(([k]) => k !== exclude).map(e => ({ e, s: fit(e) }))
    .sort((a, b) => b.s - a.s || byScore(a.e, b.e)).slice(0, n).map(x => x.e)
}
