// Controller for DELETE /api/account: the signed-in user deletes their own account.
// The /api middleware has already applied the per-network limit and checked the session, so `data.user` is the
// signed-in user; the per-user limit runs here.
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { json, limitsUnavailable, tooManyRequests, waitText } from "../_lib/http"
import { clearedSessionCookie } from "../_lib/cookies"
import { accountRules } from "../_lib/limits"
import { deleteUser } from "../_services/accounts"
import { hit } from "../_services/rateLimit"
import { revokeUser } from "../_services/session"
import { planFor } from "../_services/plans"

export const remove: PagesFunction<Env, string, RequestData> = async ({ env, data }) => {
  const user = data.user
  if (!user) return json({ error: "Not signed in." }, 401) // only if the route is ever served without the middleware
  const limit = await hit(env.DB, accountRules(user.id))
  if (!limit.ok) return limit.reason === "unavailable" ? limitsUnavailable(limit.retryAfter) : tooManyRequests(`Too many attempts. Try again in ${waitText(limit.retryAfter)}.`, limit.retryAfter)
  // A live subscription would keep charging a deleted account, so it has to be cancelled first (Polar's portal).
  try {
    const p = await planFor(env, user.id)
    if (p.source === "subscription" && !p.cancelAtPeriodEnd) return json({ error: "Cancel your Pro subscription first (account menu → Billing and invoices), then delete the account.", code: "active_subscription" }, 409)
  } catch { return json({ error: "Couldn't check your subscription right now. Try again in a moment." }, 503, { "Retry-After": "30" }) }
  if (!(await deleteUser(user.id, env))) return json({ error: "Couldn't delete the account." }, 500)
  // End every session the user still has (other devices included). Deleted first, so a failure here can't lock out an
  // account that still exists; if it fails, the account is gone anyway and its sessions expire within the week.
  try { await revokeUser(env.DB, user.id) } catch { /* see above */ }
  return json({ ok: true }, 200, { "Set-Cookie": clearedSessionCookie() })
}
