// Controllers for the middleware in front of every /api route (functions/api/_middleware.ts), after the network limit:
//  - sameOrigin: refuses cross-site POST, PUT, PATCH and DELETE. The session is a cookie, so this is the CSRF guard
//    (on top of SameSite=Strict).
//  - authenticate: every route needs a signed-in user unless it is listed in PUBLIC_ROUTES. Default deny: a route
//    added later is protected without anyone having to remember it.
import type { Env } from "../_lib/env"
import type { RequestData, Session } from "../_lib/types"
import { json } from "../_lib/http"
import { SESSION_COOKIE, clearedSessionCookie, readCookie } from "../_lib/cookies"
import { isRevoked, sessionKey, verifySession } from "../_services/session"

/** Routes that work without a session. /api/session is where a session starts and ends, so it checks the cookie itself;
 *  /api/billing/webhook is called by Polar's servers and authenticates each request by its signature;
 *  /api/funding-leads is a form founders send without an account (its own limits: functions/_lib/limits.ts). */
export const PUBLIC_ROUTES = new Set(["/api/session", "/api/billing/webhook", "/api/funding-leads"])
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"])

export const sameOrigin: PagesFunction<Env, string, RequestData> = async ({ request, next }) => {
  const origin = request.headers.get("Origin")
  if (UNSAFE_METHODS.has(request.method) && origin && origin !== new URL(request.url).origin) return json({ error: "Cross-site request refused." }, 403)
  return next()
}

export type SessionCheck =
  | { kind: "ok"; session: Session }
  | { kind: "none" }            // no cookie
  | { kind: "invalid" }         // a cookie, but forged, expired or revoked
  | { kind: "misconfigured" }   // SESSION_SECRET missing or weak
  | { kind: "unavailable" }     // the revocation list couldn't be read

/** The verified, unrevoked session on a request. Shared by the middleware and /api/session. */
export async function checkSession(request: Request, env: Env): Promise<SessionCheck> {
  const key = sessionKey(env.SESSION_SECRET)
  if (!key) return { kind: "misconfigured" }
  const token = readCookie(request, SESSION_COOKIE)
  if (!token) return { kind: "none" }
  const session = await verifySession(token, key)
  if (!session) return { kind: "invalid" }
  try {
    return (await isRevoked(env.DB, session)) ? { kind: "invalid" } : { kind: "ok", session }
  } catch {
    return { kind: "unavailable" }
  }
}

/** The response for a request without a usable session, or null when it has one. */
export function refusal(check: SessionCheck): Response | null {
  switch (check.kind) {
    case "ok": return null
    case "misconfigured": return json({ error: "Sign-in isn't set up on the server." }, 500)
    case "unavailable": return json({ error: "This is busy right now. Try again in a moment." }, 503, { "Retry-After": "30" })
    case "invalid": return json({ error: "Your session has ended. Sign in again." }, 401, { "Set-Cookie": clearedSessionCookie() })
    case "none": return json({ error: "Sign in to continue." }, 401)
  }
}

export const authenticate: PagesFunction<Env, string, RequestData> = async ({ request, env, data, next }) => {
  if (PUBLIC_ROUTES.has(new URL(request.url).pathname)) return next()
  const check = await checkSession(request, env)
  if (check.kind !== "ok") return refusal(check)!
  data.user = check.session.user
  data.session = check.session
  return next()
}
