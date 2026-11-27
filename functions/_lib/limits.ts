// Every API rate limit in one place, so it's easy to see what each route allows and why. Windows are fixed UTC
// minutes, hours and days (a "day" resets at midnight UTC). The daily AI limits can be changed in wrangler.toml [vars].
import type { Env } from "./env"
import type { Rule, Window } from "../_services/rateLimit"

/** A positive whole number from a config string. A missing or mistyped value gives the default, never "no limit". */
export function positiveInt(value: string | undefined, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback
}

/**
 * Per network, on every /api route, before sign-in is looked up (functions/api/_middleware.ts). Stops floods and token
 * guessing and keeps junk traffic off Supabase. A route added later without its own entry shares the default budget.
 */
const NETWORK: Record<string, { max: number; per: Window }> = {
  "/api/ai": { max: 30, per: "minute" },      // a Bob question is up to 8 calls; leaves room for a shared office network
  "/api/account": { max: 5, per: "minute" },  // deleting an account is one call
  "/api/session": { max: 30, per: "minute" },  // sign-in exchange, a status check per page load, sign-out
  "/api/benchmarks": { max: 30, per: "minute" },
  "/api/exports": { max: 20, per: "minute" },
  "/api/billing/me": { max: 30, per: "minute" },
  "/api/billing/checkout": { max: 10, per: "minute" },
  "/api/billing/portal": { max: 10, per: "minute" },
  "/api/billing/redeem": { max: 10, per: "minute" },   // with the per-user limit, caps guessing cohort codes
  "/api/billing/attribution": { max: 10, per: "minute" },
  "/api/billing/webhook": { max: 300, per: "minute" }, // Polar's servers: a burst of redeliveries must not be refused
  "/api/funding-leads": { max: 5, per: "minute" },     // public form: one request is one call
}
const NETWORK_DEFAULT: { max: number; per: Window } = { max: 60, per: "minute" }

/**
 * Which budget a request path draws on. Case and repeated or trailing slashes don't make a new one ("/API//ai/" is
 * "/api/ai"), and every path that isn't a known route shares a single "other" budget. Otherwise changing the path
 * would buy more requests, and each new path would write a new counter row.
 */
export function routeKey(path: string): string {
  const canonical = "/" + path.toLowerCase().split("/").filter(Boolean).join("/")
  return Object.hasOwn(NETWORK, canonical) ? canonical : "other"
}

export const networkRule = (path: string, network: string): Rule => {
  const key = routeKey(path)
  return { name: `net:${key}`, subject: network, ...(NETWORK[key] ?? NETWORK_DEFAULT) }
}

/** POST /api/ai, after sign-in. Every call costs money, so these are the tight ones. Free users get fewer calls a day
 *  (AI_FREE_DAILY_LIMIT, default 10); Pro users get AI_DAILY_LIMIT (default 40). Both count in the same daily window. */
export const aiRules = (env: Pick<Env, "AI_DAILY_LIMIT" | "AI_FREE_DAILY_LIMIT" | "AI_NETWORK_DAILY_LIMIT" | "AI_GLOBAL_DAILY_LIMIT">, userId: string, network: string, paid = false): Rule[] => [
  { name: "ai:user:minute", subject: userId, max: 12, per: "minute" },                                         // one question at full tool depth, not a script
  { name: "ai:user:day", subject: userId, max: paid ? positiveInt(env.AI_DAILY_LIMIT, 40) : positiveInt(env.AI_FREE_DAILY_LIMIT, 10), per: "day" },
  { name: "ai:network:day", subject: network, max: positiveInt(env.AI_NETWORK_DAILY_LIMIT, 200), per: "day" }, // accounts are free; caps one network making many
  { name: "ai:all:day", subject: "all", max: positiveInt(env.AI_GLOBAL_DAILY_LIMIT, 2000), per: "day" },       // ceiling on the whole day's bill
]

/** DELETE /api/account, after sign-in. Deleting is one call; a few retries are plenty. */
export const accountRules = (userId: string): Rule[] => [
  { name: "account:user:hour", subject: userId, max: 3, per: "hour" },
]

/** Checkout, customer portal, cohort codes and attribution, after sign-in. A person needs a handful of these a day. */
export const billingRules = (userId: string): Rule[] => [
  { name: "billing:user:hour", subject: userId, max: 20, per: "hour" },
]

/** POST /api/exports, after sign-in. Each export rebuilds the model on the server. */
export const exportRules = (userId: string): Rule[] => [
  { name: "exports:user:hour", subject: userId, max: 60, per: "hour" },
]

/** POST /api/funding-leads, no sign-in. A founder sends this once; the limits keep scripts from filling the table. */
export const leadRules = (network: string, email: string): Rule[] => [
  { name: "leads:network:day", subject: network, max: 5, per: "day" },
  { name: "leads:email:day", subject: email, max: 2, per: "day" },
  { name: "leads:all:day", subject: "all", max: 200, per: "day" },
]
