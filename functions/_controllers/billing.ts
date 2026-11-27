// Controllers for /api/billing/*:
//  GET  /api/billing/me           the signed-in user's plan and what it unlocks
//  POST /api/billing/checkout     starts a Polar checkout (pro_month, pro_year or cohort) and returns its URL
//  POST /api/billing/portal       a link to Polar's customer portal (change card, switch plan, cancel, invoices)
//  POST /api/billing/redeem       a founder joins an accelerator cohort with its code
//  POST /api/billing/attribution  where the user first came from (utm_source etc.), stored once
//  POST /api/billing/webhook      Polar's webhooks. Public route: the signature is the authentication.
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { json, limitsUnavailable, tooManyRequests, waitText } from "../_lib/http"
import { billingRules } from "../_lib/limits"
import { verifyWebhook } from "../_lib/webhook"
import { FEATURES, ownedCohorts, planFor } from "../_services/plans"
import { applyEvent, cohortMonths, cohortSeats, productId, type Product } from "../_services/billing"
import { createCheckout, createPortal } from "../_services/polar"
import { hit } from "../_services/rateLimit"
import { rpc } from "../_services/supabase"

type Handler = PagesFunction<Env, string, RequestData>
const MAX_WEBHOOK_BODY = 256_000
const PRODUCTS = new Set<Product>(["pro_month", "pro_year", "cohort"])
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try { const b = await request.json(); return isObj(b) ? b : null } catch { return null }
}

/** Per-user limit shared by checkout, portal, redeem and attribution: a person needs a handful of these a day. */
async function limited(env: Env, userId: string): Promise<Response | null> {
  const v = await hit(env.DB, billingRules(userId))
  if (v.ok) return null
  return v.reason === "unavailable" ? limitsUnavailable(v.retryAfter) : tooManyRequests(`Too many attempts. Try again in ${waitText(v.retryAfter)}.`, v.retryAfter)
}

export const me: Handler = async ({ env, data }) => {
  if (!data.user) return json({ error: "Sign in to continue." }, 401)
  try {
    const [p, owned] = await Promise.all([planFor(env, data.user.id), ownedCohorts(env, data.user.id)])
    return json({ ...p, features: FEATURES[p.plan], cohort: { seats: cohortSeats(env), months: cohortMonths(env) }, owned })
  } catch {
    return json({ error: "Couldn't check your plan right now. Try again in a moment." }, 503, { "Retry-After": "30" })
  }
}

export const checkout: Handler = async ({ request, env, data }) => {
  if (!data.user) return json({ error: "Sign in to upgrade." }, 401)
  const b = await body(request)
  const product = b?.product as Product
  if (!PRODUCTS.has(product)) return json({ error: "Pick a plan." }, 400)
  const id = productId(env, product)
  if (!id || !env.POLAR_ACCESS_TOKEN) return json({ error: "Payments aren't switched on yet." }, 503)
  const stop = await limited(env, data.user.id); if (stop) return stop
  if (product !== "cohort") {
    try { if ((await planFor(env, data.user.id)).source === "subscription") return json({ error: "You already have Pro. Manage it from your account.", code: "already_pro" }, 409) }
    catch { return json({ error: "Couldn't check your plan right now. Try again in a moment." }, 503, { "Retry-After": "30" }) }
  }
  const origin = new URL(request.url).origin
  const metadata: Record<string, string> = { user_id: data.user.id, product }
  if (product === "cohort") {
    const name = typeof b?.cohortName === "string" ? b.cohortName.trim().slice(0, 80) : ""
    metadata.cohort_name = name || "Cohort"
    metadata.seats = String(cohortSeats(env))   // set here, never by the browser
  }
  const url = await createCheckout(env, { productId: id, userId: data.user.id, successUrl: `${origin}/?checkout=done#tool`, metadata })
  return url ? json({ url }) : json({ error: "Couldn't open the checkout. Try again in a minute." }, 502)
}

export const portal: Handler = async ({ request, env, data }) => {
  if (!data.user) return json({ error: "Sign in to continue." }, 401)
  if (!env.POLAR_ACCESS_TOKEN) return json({ error: "Payments aren't switched on yet." }, 503)
  const stop = await limited(env, data.user.id); if (stop) return stop
  const url = await createPortal(env, { userId: data.user.id, returnUrl: `${new URL(request.url).origin}/#tool` })
  return url ? json({ url }) : json({ error: "No purchases on this account yet." }, 404)
}

const REDEEM: Record<string, [number, string]> = {
  joined: [200, "You're in. Every Pro tool is unlocked for the cohort."],
  already_member: [200, "You're already in this cohort."],
  not_found: [404, "That code doesn't match a cohort. Check it with your programme."],
  expired: [410, "That cohort's access has ended."],
  full: [409, "Every seat in that cohort is taken. Ask your programme for more seats."],
}

export const redeem: Handler = async ({ request, env, data }) => {
  if (!data.user) return json({ error: "Sign in to join a cohort." }, 401)
  const b = await body(request)
  const code = typeof b?.code === "string" ? b.code.trim().toUpperCase() : ""
  if (!/^[A-Z0-9]{10}$/.test(code)) return json({ error: "A cohort code is 10 letters and numbers." }, 400)
  const stop = await limited(env, data.user.id); if (stop) return stop
  let result: string
  try { result = await rpc<string>(env, "billing_join_cohort", { p_user: data.user.id, p_code: code }) }
  catch { return json({ error: "Couldn't check that code right now. Try again in a moment." }, 503, { "Retry-After": "30" }) }
  const [status, message] = REDEEM[result] ?? [500, "Something went wrong."]
  return json(status === 200 ? { ok: true, message } : { error: message }, status)
}

const clip = (v: unknown, max: number) => typeof v === "string" ? v.replace(/[^\w .:/@+-]/g, "").slice(0, max) || null : null

export const attribution: Handler = async ({ request, env, data }) => {
  if (!data.user) return json({ error: "Sign in to continue." }, 401)
  const b = await body(request)
  if (!b) return json({ error: "Bad JSON." }, 400)
  const stop = await limited(env, data.user.id); if (stop) return stop
  const first = typeof b.firstSeen === "string" && !Number.isNaN(Date.parse(b.firstSeen)) ? new Date(b.firstSeen).toISOString() : null
  try {
    await rpc(env, "billing_record_attribution", {
      p_user: data.user.id, p_source: clip(b.source, 80), p_medium: clip(b.medium, 80), p_campaign: clip(b.campaign, 120), p_ref: clip(b.ref, 120), p_first_seen: first,
    })
  } catch { return json({ ok: false }, 202) }   // attribution is nice to have; never bother the user about it
  return json({ ok: true })
}

export const webhook: Handler = async ({ request, env }) => {
  if (!env.POLAR_WEBHOOK_SECRET) return json({ error: "Not configured." }, 503)
  if (Number(request.headers.get("Content-Length") || 0) > MAX_WEBHOOK_BODY) return json({ error: "Too large." }, 413)
  const raw = await request.text()
  if (raw.length > MAX_WEBHOOK_BODY) return json({ error: "Too large." }, 413)
  const check = await verifyWebhook(env.POLAR_WEBHOOK_SECRET, request.headers, raw)
  if (!check.ok) return json({ error: "Invalid signature." }, 401)
  let event: unknown
  try { event = JSON.parse(raw) } catch { return json({ error: "Bad JSON." }, 400) }
  if (!isObj(event)) return json({ error: "Bad event." }, 400)
  try {
    const applied = await applyEvent(env, check.id, event)
    return json({ ok: true, action: applied.action })
  } catch {
    return json({ error: "Couldn't store the event. Retry." }, 500)   // Polar retries; every step is idempotent
  }
}
