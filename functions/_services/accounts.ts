// Service: account administration with the Supabase service-role key.
import type { Env } from "../_lib/env"

/** Deletes a user from Supabase Auth. Their saved companies go with it (ON DELETE CASCADE). true when it worked. */
export async function deleteUser(userId: string, env: Pick<Env, "SUPABASE_URL" | "SUPABASE_SERVICE_ROLE_KEY">): Promise<boolean> {
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, apikey: env.SUPABASE_SERVICE_ROLE_KEY },
  })
  return r.ok
}
