// The browser's client for the server routes in functions/api/. Every call to /api/* goes through here.
// Requests are same-origin, so the browser sends the session cookie by itself; page scripts never see the session
// token (it is HttpOnly). Callers decide what a status code means for their screen.

export type AIToolSpec = { name: string; description: string; input_schema: unknown }
export type AppSession = { userId: string; expiresAt: number } // expiresAt: unix seconds

/** POST /api/ai: one round-trip to Claude for the signed-in user. */
export function postAI(body: { messages: unknown[]; tools?: AIToolSpec[] }, signal?: AbortSignal): Promise<Response> {
  return fetch("/api/ai", { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
}

/** DELETE /api/account: deletes the signed-in user's account and every saved company. */
export function deleteAccount(): Promise<Response> {
  return fetch("/api/account", { method: "DELETE" })
}

/** POST /api/session: turns a fresh Supabase sign-in into the app's session cookie, valid for 7 days. */
export function startSession(supabaseAccessToken: string): Promise<Response> {
  return fetch("/api/session", { method: "POST", headers: { Authorization: `Bearer ${supabaseAccessToken}` } })
}

/** GET /api/session: 200 with the session while the cookie is valid, 401 once it has expired or been revoked. */
export function sessionStatus(): Promise<Response> {
  return fetch("/api/session")
}

/** DELETE /api/session: signs out of the app (revokes the session and clears the cookie). */
export function endSession(): Promise<Response> {
  return fetch("/api/session", { method: "DELETE" })
}

/** POST /api/funding-leads: a founder asks to be put in touch with an ENISA / Neotec firm. No account needed. */
export function postFundingLead(body: unknown): Promise<Response> {
  return fetch("/api/funding-leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
}
