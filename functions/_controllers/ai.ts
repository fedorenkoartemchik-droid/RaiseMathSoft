// Controller for POST /api/ai: one round-trip to Claude for a signed-in user. Tools run in the browser; this relays.
// HTTP in, HTTP out: request checks, rate limits and status codes live here, the work is done by services.
// The /api middleware has already applied the per-network limit and checked the session, so `data.user` is the
// signed-in user; the per-user and global limits run here.
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { clientNetwork, json, limitsUnavailable, tooManyRequests, waitText } from "../_lib/http"
import { aiRules } from "../_lib/limits"
import { hit, type Rule } from "../_services/rateLimit"
import { askClaude } from "../_services/claude"
import { planFor } from "../_services/plans"
import { checkAIRequest } from "../_lib/ai-request"

const MAX_BODY = 8_000_000   // 8 deck images as base64 plus text; each part is then checked (functions/_lib/ai-request.ts)
const SYSTEM = "You are Bob, the assistant inside Raise Maths, a fundraising maths tool for early-stage founders. Be frank and short. Never invent numbers: use the tools for any runway, break-even or milestone figure. You give general information, not financial, legal or investment advice."

/** What to tell the founder when an AI limit is full. */
function limitMessage(rule: Rule, retryAfter: number, paid = false): string {
  switch (rule.name) {
    case "ai:user:minute": return `Bob takes up to ${rule.max} calls a minute. Try again in ${waitText(retryAfter)}.`
    case "ai:user:day": return `You've used today's ${rule.max} AI calls. The quick questions still work; the limit resets at midnight UTC.${paid ? "" : " Pro raises the daily allowance."}`
    case "ai:network:day": return `Your network has used today's ${rule.max} AI calls. The quick questions still work; the limit resets at midnight UTC.`
    default: return "Bob has reached today's limit for everyone. The quick questions still work; try again after midnight UTC."
  }
}

export const chat: PagesFunction<Env, string, RequestData> = async ({ request, env, data }) => {
  const user = data.user
  if (!user) return json({ error: "Sign in to use Bob." }, 401) // only if the route is ever served without the middleware

  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY) return json({ error: "Request too large." }, 413)
  let body: unknown
  try { body = await request.json() } catch { return json({ error: "Bad JSON." }, 400) }
  // only the shape Raise Maths sends gets through, rebuilt field by field (functions/_lib/ai-request.ts)
  const checked = checkAIRequest(body)
  if (!checked.ok) return json({ error: checked.error }, 400)
  const { messages, tools } = checked.request

  // counted only for well-formed requests from signed-in users, so a malformed request doesn't use up the day
  // Pro users get the larger daily allowance. If the plan can't be read, Bob still works on the free allowance.
  const paid = await planFor(env, user.id).then(p => p.plan === "pro", () => false)
  const limit = await hit(env.DB, aiRules(env, user.id, clientNetwork(request), paid))
  if (!limit.ok) return limit.reason === "unavailable" ? limitsUnavailable(limit.retryAfter) : tooManyRequests(limitMessage(limit.rule, limit.retryAfter, paid), limit.retryAfter)

  const reply = await askClaude({ system: SYSTEM, messages, tools }, env)
  if (!reply.ok) return reply.reason === "busy" ? json({ error: "Bob is busy right now. Try again in a minute." }, 429, { "Retry-After": "60" }) : json({ error: "AI service error." }, 502)
  return json({ content: reply.content, stop_reason: reply.stop_reason })
}
