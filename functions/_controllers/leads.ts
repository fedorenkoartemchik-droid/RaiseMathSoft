// Controller for POST /api/funding-leads: a founder asks, from the Public money planner, to be put in touch with a
// firm that prepares ENISA and Neotec applications. Public (no account needed), so it is tightly limited: per
// network per minute (middleware), per network per day, per email per day and a ceiling for everyone per day.
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { clientNetwork, json, limitsUnavailable, tooManyRequests, waitText } from "../_lib/http"
import { leadRules } from "../_lib/limits"
import { LEAD_MAX_BYTES, parseLead } from "../_lib/lead-request"
import { hit } from "../_services/rateLimit"
import { leadNumbers, saveLead } from "../_services/leads"

export const create: PagesFunction<Env, string, RequestData> = async ({ request, env }) => {
  if (Number(request.headers.get("Content-Length") ?? 0) > LEAD_MAX_BYTES) return json({ error: "That's too long." }, 413)
  const parsed = parseLead(await request.text())
  if (!parsed.ok) return parsed.silent ? json({ ok: true }) : json({ error: parsed.error }, parsed.status)
  const n = leadNumbers(parsed.lead.inputs)
  if (n.enisa <= 0 && n.neotec <= 0) return json({ error: "With these numbers there's no ENISA loan or Neotec grant to apply for yet." }, 422)
  const limit = await hit(env.DB, leadRules(clientNetwork(request), parsed.lead.email))
  if (!limit.ok) return limit.reason === "unavailable" ? limitsUnavailable(limit.retryAfter) : tooManyRequests(`We already have your request. Try again in ${waitText(limit.retryAfter)}.`, limit.retryAfter)
  try { await saveLead(env.DB, parsed.lead, n) }
  catch { return json({ error: "Couldn't save your request. Try again in a moment." }, 503, { "Retry-After": "30" }) }
  return json({ ok: true }, 201)
}
