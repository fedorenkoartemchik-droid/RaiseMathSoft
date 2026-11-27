// Service: the server's own calls to Supabase's REST API with the service-role key. Only the billing functions in
// supabase/migrations/003_billing.sql are called this way; they are closed to the browser.
import type { Env } from "../_lib/env"

export type SupabaseEnv = Pick<Env, "SUPABASE_URL" | "SUPABASE_SERVICE_ROLE_KEY">

/** Calls a Postgres function (POST /rest/v1/rpc/<fn>). Throws when Supabase can't be reached or refuses: callers decide
 *  whether that fails closed (most) or degrades. */
export async function rpc<T>(env: SupabaseEnv, fn: string, args: Record<string, unknown>): Promise<T> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("supabase not configured")
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      "Content-Type": "application/json", Accept: "application/json",
    },
    body: JSON.stringify(args),
  })
  if (!r.ok) throw new Error(`supabase ${fn}: ${r.status}`)
  const text = await r.text()
  return (text ? JSON.parse(text) : null) as T
}
