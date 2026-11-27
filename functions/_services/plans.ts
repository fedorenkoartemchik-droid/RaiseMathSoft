// Service: which plan a user is on, and what each plan unlocks. The database decides (public.billing_plan, from
// Polar's webhooks); this turns its answer into features the controllers check.
import { rpc, type SupabaseEnv } from "./supabase"

export type PlanName = "free" | "pro"
export type Plan = {
  plan: PlanName
  source: "subscription" | "cohort" | null
  periodEnd: string | null
  cancelAtPeriodEnd: boolean
  cohortName: string | null
}
export type Feature = "scenarios" | "benchmarks" | "exports" | "onePager" | "lessons"

/** What each plan includes. Free: Bob (10 calls a day) and the base-case forecast. Pro: everything. */
export const FEATURES: Record<PlanName, Record<Feature, boolean>> = {
  free: { scenarios: false, benchmarks: false, exports: false, onePager: false, lessons: false },
  pro: { scenarios: true, benchmarks: true, exports: true, onePager: true, lessons: true },
}
export const FREE: Plan = { plan: "free", source: null, periodEnd: null, cancelAtPeriodEnd: false, cohortName: null }

type Row = { plan: string; source: string | null; period_end: string | null; cancel_at_period_end: boolean | null; cohort_name: string | null }

/** The user's plan right now. Throws if Supabase can't be reached: paid features then fail closed. */
export async function planFor(env: SupabaseEnv, userId: string): Promise<Plan> {
  const rows = await rpc<Row[]>(env, "billing_plan", { p_user: userId })
  const r = rows?.[0]
  if (!r || r.plan !== "pro") return FREE
  return {
    plan: "pro", source: r.source === "cohort" ? "cohort" : "subscription", periodEnd: r.period_end,
    cancelAtPeriodEnd: !!r.cancel_at_period_end, cohortName: r.cohort_name,
  }
}

export const can = (plan: Plan, feature: Feature) => FEATURES[plan.plan][feature]

export type OwnedCohort = { name: string; joinCode: string; seats: number; used: number; expiresAt: string }

/** Cohorts this user bought (an accelerator's account), with their join codes. Empty for almost everyone. */
export async function ownedCohorts(env: SupabaseEnv, userId: string): Promise<OwnedCohort[]> {
  const rows = await rpc<{ name: string; join_code: string; seats: number; used: number; expires_at: string }[]>(env, "billing_owned_cohorts", { p_user: userId })
  return (rows ?? []).map(r => ({ name: r.name, joinCode: r.join_code, seats: r.seats, used: r.used, expiresAt: r.expires_at }))
}
