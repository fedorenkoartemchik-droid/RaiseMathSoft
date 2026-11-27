// Service: one call to the Anthropic Messages API with the server's key. The key never reaches the browser.
import type { Env } from "../_lib/env"

export const DEFAULT_MODEL = "claude-sonnet-5-5"

export type ClaudeRequest = { system: string; messages: unknown[]; tools?: unknown[]; maxTokens?: number }
export type ClaudeReply = { ok: true; content: unknown[]; stop_reason: string } | { ok: false; reason: "busy" | "failed" }

/** Sends one request. "busy" when Anthropic rate-limits us, "failed" for any other error, network errors included. */
export async function askClaude(req: ClaudeRequest, env: Pick<Env, "ANTHROPIC_API_KEY" | "ANTHROPIC_MODEL">): Promise<ClaudeReply> {
  let r: Response
  try {
    r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: env.ANTHROPIC_MODEL || DEFAULT_MODEL, max_tokens: req.maxTokens ?? 2000, system: req.system, messages: req.messages,
        ...(req.tools?.length ? { tools: req.tools } : {}),
      }),
    })
  } catch {
    return { ok: false, reason: "failed" }
  }
  if (r.status === 429) return { ok: false, reason: "busy" }
  if (!r.ok) return { ok: false, reason: "failed" }
  const out = (await r.json()) as { content: unknown[]; stop_reason: string }
  return { ok: true, content: out.content, stop_reason: out.stop_reason }
}
