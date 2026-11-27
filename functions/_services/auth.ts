// Service: who a Supabase access token belongs to, checked with Supabase. Used once, when a sign-in is exchanged for
// the app's own session (functions/_controllers/session.ts); after that the session cookie is checked locally.
import type { Env } from "../_lib/env"

export type User = { id: string; email?: string; lastSignInAt?: string }

/** The user a Supabase access token belongs to, or null when the token is missing, expired or invalid. */
export async function getUser(token: string, env: Pick<Env, "SUPABASE_URL" | "SUPABASE_ANON_KEY">): Promise<User | null> {
  if (!token) return null
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_ANON_KEY } })
  if (!r.ok) return null
  const u = (await r.json()) as { id?: string; email?: string; last_sign_in_at?: string }
  return u.id ? { id: u.id, email: u.email, lastSignInAt: u.last_sign_in_at } : null
}
