// Controller for GET /api/benchmarks: the Spanish company benchmarks (SABI aggregates by sector, cohort and age). A paid
// feature, so the data lives on the server and is sent only to Pro users; it is not in the public JavaScript.
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { json } from "../_lib/http"
import { can, planFor } from "../_services/plans"
import { SPAIN_SECTORS } from "../../src/lib/spain-data"

export const spain: PagesFunction<Env, string, RequestData> = async ({ env, data }) => {
  if (!data.user) return json({ error: "Sign in to see the benchmarks." }, 401)
  let ok: boolean
  try { ok = can(await planFor(env, data.user.id), "benchmarks") }
  catch { return json({ error: "Couldn't check your plan right now. Try again in a moment." }, 503, { "Retry-After": "30" }) }
  if (!ok) return json({ error: "Benchmarks are part of Pro.", code: "upgrade" }, 402)
  // private: one user's browser may keep it for 10 minutes; shared caches never store it
  return json({ spain: SPAIN_SECTORS }, 200, { "Cache-Control": "private, max-age=600" })
}
