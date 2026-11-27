// Service: turns Polar's webhooks into rows in Supabase (supabase/migrations/003_billing.sql). Every write is
// idempotent, so a redelivered or out-of-order webhook is harmless: subscriptions keep the newest state (Polar's
// modified_at), a cohort is created once per order, and each webhook is stored once by its id.
import type { Env } from "../_lib/env"
import { positiveInt } from "../_lib/limits"
import { rpc } from "./supabase"

export type Product = "pro_month" | "pro_year" | "cohort"
export type BillingEnv = Pick<Env, "SUPABASE_URL" | "SUPABASE_SERVICE_ROLE_KEY" | "POLAR_PRODUCT_PRO_MONTH" | "POLAR_PRODUCT_PRO_YEAR" | "POLAR_PRODUCT_COHORT" | "COHORT_SEATS" | "COHORT_MONTHS">

export const productId = (env: BillingEnv, p: Product) =>
  ({ pro_month: env.POLAR_PRODUCT_PRO_MONTH, pro_year: env.POLAR_PRODUCT_PRO_YEAR, cohort: env.POLAR_PRODUCT_COHORT })[p] || null

export function productName(env: BillingEnv, id: unknown): Product | null {
  if (typeof id !== "string" || !id) return null
  return id === env.POLAR_PRODUCT_PRO_MONTH ? "pro_month" : id === env.POLAR_PRODUCT_PRO_YEAR ? "pro_year" : id === env.POLAR_PRODUCT_COHORT ? "cohort" : null
}

export const cohortSeats = (env: BillingEnv) => Math.min(500, positiveInt(env.COHORT_SEATS, 20))
export const cohortMonths = (env: BillingEnv) => Math.min(24, positiveInt(env.COHORT_MONTHS, 6))

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : {})
const s = (v: unknown) => (typeof v === "string" && v ? v : null)
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null)

/** Our user id for a Polar object: the metadata our checkout set, else the customer's external id. */
export function userOf(data: Obj): string | null {
  const id = s(obj(data.metadata).user_id) ?? s(obj(data.customer).external_id) ?? s(data.external_customer_id)
  return id && UUID.test(id) ? id.toLowerCase() : null
}

export type Applied = { action: "subscription" | "cohort_created" | "cohort_ended" | "recorded"; user: string | null; joinCode?: string }

/** Applies one verified webhook. Throws if Supabase refuses, so the controller answers 500 and Polar retries. */
export async function applyEvent(env: BillingEnv, webhookId: string, event: Obj): Promise<Applied> {
  const type = s(event.type) ?? "unknown"
  const data = obj(event.data)
  const user = userOf(data)
  const product = productName(env, data.product_id) ?? s(obj(data.metadata).product)
  let applied: Applied = { action: "recorded", user }

  if (type.startsWith("subscription.") && user && product !== "cohort" && s(data.id)) {
    await rpc(env, "billing_apply_subscription", {
      p_user: user, p_subscription: s(data.id), p_customer: s(data.customer_id) ?? s(obj(data.customer).id),
      p_status: s(data.status) ?? "unknown", p_interval: data.recurring_interval === "year" ? "year" : data.recurring_interval === "month" ? "month" : null,
      p_period_end: s(data.current_period_end), p_cancel_at_period_end: data.cancel_at_period_end === true,
      p_modified_at: s(data.modified_at) ?? s(event.timestamp) ?? s(data.created_at),
    })
    applied = { action: "subscription", user }
  } else if (type === "order.paid" && product === "cohort" && s(data.id)) {
    const meta = obj(data.metadata)
    const seats = Math.min(500, Math.max(1, Number(meta.seats) || cohortSeats(env)))
    const start = Date.parse(s(data.created_at) ?? "") || Date.now()
    const expires = new Date(start); expires.setUTCMonth(expires.getUTCMonth() + cohortMonths(env))
    const joinCode = await rpc<string>(env, "billing_create_cohort", {
      p_owner: user, p_order: s(data.id), p_name: s(meta.cohort_name) ?? "Cohort", p_seats: seats, p_expires_at: expires.toISOString(),
    })
    applied = { action: "cohort_created", user, joinCode }
  } else if (type === "order.refunded" && product === "cohort" && s(data.id)) {
    await rpc(env, "billing_end_cohort", { p_order: s(data.id) })
    applied = { action: "cohort_ended", user }
  }

  // Stored last: if a step above fails, Polar redelivers and the whole event is applied again (each step is idempotent).
  await rpc(env, "billing_record_event", {
    p_id: webhookId, p_type: type, p_user: user, p_product: product ?? s(data.product_id),
    p_customer: s(data.customer_id) ?? s(obj(data.customer).id),
    p_subscription: type.startsWith("subscription.") ? s(data.id) : s(data.subscription_id),
    p_order: type.startsWith("order.") ? s(data.id) : null,
    p_status: s(data.status), p_amount: n(data.total_amount) ?? n(data.amount), p_currency: s(data.currency),
    p_occurred_at: s(event.timestamp) ?? s(data.modified_at) ?? s(data.created_at),
  })
  return applied
}
