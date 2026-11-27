// Controller for /api/session, the app's own sign-in session:
//  POST   exchanges a fresh Supabase sign-in (its access token as a Bearer header) for a session cookie: a JWT that
//         expires in 7 days. Page scripts never see it (HttpOnly).
//  GET    says whether the session cookie is valid, and until when.
//  DELETE signs out: revokes the session and clears the cookie.
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { bearerToken, json } from "../_lib/http"
import { clearedSessionCookie, sessionCookie } from "../_lib/cookies"
import { getUser } from "../_services/auth"
import { SESSION_SECONDS, issueSession, revokeSession, sessionKey } from "../_services/session"
import { checkSession, refusal } from "./auth"

/** How recent a Supabase sign-in must be to start a session. */
const FRESH_SIGN_IN_SECONDS = 10 * 60

export const create: PagesFunction<Env, string, RequestData> = async ({ request, env }) => {
  const key = sessionKey(env.SESSION_SECRET)
  if (!key) return json({ error: "Sign-in isn't set up on the server." }, 500)
  const user = await getUser(bearerToken(request), env)
  if (!user) return json({ error: "Sign in first." }, 401)
  // Only a sign-in from the last few minutes starts a session. Supabase's own token refreshes itself indefinitely, so
  // if any Supabase token could start one, the week-long session would renew forever and "expires in a week" would
  // mean nothing. After the week, the user signs in again with a new email link.
  const age = Date.now() - Date.parse(user.lastSignInAt ?? "")
  if (!(age <= FRESH_SIGN_IN_SECONDS * 1000)) return json({ error: "That sign-in is too old to start a session. Sign in again.", code: "stale_sign_in" }, 401)
  const { token, session } = await issueSession({ id: user.id }, key)
  return json({ userId: user.id, expiresAt: session.expiresAt }, 200, { "Set-Cookie": sessionCookie(token, SESSION_SECONDS) })
}

export const show: PagesFunction<Env, string, RequestData> = async ({ request, env }) => {
  const check = await checkSession(request, env)
  if (check.kind !== "ok") return refusal(check)!
  return json({ userId: check.session.user.id, expiresAt: check.session.expiresAt })
}

export const destroy: PagesFunction<Env, string, RequestData> = async ({ request, env }) => {
  const check = await checkSession(request, env)
  let revoked = false
  if (check.kind === "ok") {
    try { await revokeSession(env.DB, check.session); revoked = true } catch { /* the cookie is still cleared below */ }
  }
  return json({ ok: true, revoked }, 200, { "Set-Cookie": clearedSessionCookie() })
}
