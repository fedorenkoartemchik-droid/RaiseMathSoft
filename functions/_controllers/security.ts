// Controller for the first step of the /api middleware (functions/api/_middleware.ts): adds the security headers to
// whatever the later steps or the route answer, refusals (401, 403, 429, 503) included.
import type { Env } from "../_lib/env"
import { API_SECURITY_HEADERS } from "../_lib/security"

export const securityHeaders: PagesFunction<Env> = async ({ next }) => {
  const res = await next()
  const out = new Response(res.body, res) // a copy: headers on a passed-through response can be read-only
  for (const [name, value] of Object.entries(API_SECURITY_HEADERS)) out.headers.set(name, value)
  return out
}
