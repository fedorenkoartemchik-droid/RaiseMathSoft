// Controller for the middleware in front of every /api route (functions/api/_middleware.ts): the per-network rate
// limit, checked before the route's own controller runs and before any sign-in is looked up.
import type { Env } from "../_lib/env"
import { clientNetwork, limitsUnavailable, tooManyRequests, waitText } from "../_lib/http"
import { networkRule } from "../_lib/limits"
import { hit } from "../_services/rateLimit"

export const networkLimit: PagesFunction<Env> = async ({ request, env, next }) => {
  const v = await hit(env.DB, [networkRule(new URL(request.url).pathname, clientNetwork(request))])
  if (v.ok) return next()
  if (v.reason === "unavailable") return limitsUnavailable(v.retryAfter)
  return tooManyRequests(`Too many requests from your network. Try again in ${waitText(v.retryAfter)}.`, v.retryAfter)
}
