// The AI client. Same shape the app used inside Claude (sample(input, opts) and sample.json(prompt, opts)),
// but it talks to our own server at /api/ai, which holds the Anthropic key. The session cookie proves the user is signed in.
// Tools run here in the browser: the server returns tool calls, we run them against the forecast and send the results back.
import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/lib/auth"
import { postAI } from "@/lib/api"
import { claudeCapability } from "@/lib/runtime"

export type Tool = { name: string; description: string; inputSchema?: any; execute: (input: any) => any }
type Msg = { role: "user" | "assistant"; content: any }
type Opts = { tools?: Tool[]; signal?: AbortSignal; onText?: (p: { text: string; delta: string }) => void; images?: Blob[]; cache?: boolean; modelTier?: string }
export type AIError = { code: "not_granted" | "rate_limited" | "cancelled" | "failed"; message: string; text?: string }

const blobTo64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(b) })

/** onUnauthorized: called when the server says the session is gone (401), so the page can sign the user out. */
export function makeAI(onUnauthorized?: () => void) {
  async function call(messages: Msg[], tools: Tool[] | undefined, signal?: AbortSignal) {
    let r: Response
    try {
      r = await postAI({ messages, tools: tools?.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema ?? { type: "object", properties: {} } })) }, signal)
    } catch (e: any) {
      throw { code: e?.name === "AbortError" ? "cancelled" : "failed", message: "Network error" } as AIError
    }
    if (r.status === 401) { onUnauthorized?.(); throw { code: "not_granted", message: "Sign in to use Bob." } as AIError }
    if (r.status === 429 || r.status === 503) throw { code: "rate_limited", message: (await r.json().catch(() => ({})))?.error ?? "Daily limit reached." } as AIError
    if (!r.ok) throw { code: "failed", message: "The AI service failed." } as AIError
    return r.json() as Promise<{ content: any[]; stop_reason: string }>
  }

  async function run(input: string | Msg[], opts: Opts = {}) {
    const msgs: Msg[] = typeof input === "string" ? [{ role: "user", content: input }] : input.map(m => ({ ...m }))
    if (opts.images?.length) {
      const last = msgs[msgs.length - 1]
      const imgs = await Promise.all(opts.images.map(async b => ({ type: "image", source: { type: "base64", media_type: b.type || "image/jpeg", data: await blobTo64(b) } })))
      last.content = [...imgs, { type: "text", text: String(last.content) }]
    }
    let text = ""
    for (let step = 0; step < 8; step++) {
      const res = await call(msgs, opts.tools, opts.signal)
      const said = res.content.filter(b => b.type === "text").map(b => b.text).join("")
      if (said) { text = said; opts.onText?.({ text, delta: said }) }
      const uses = res.content.filter(b => b.type === "tool_use")
      if (res.stop_reason !== "tool_use" || !uses.length) return { text, truncated: res.stop_reason === "max_tokens" }
      msgs.push({ role: "assistant", content: res.content })
      msgs.push({ role: "user", content: await Promise.all(uses.map(async u => {
        const t = opts.tools?.find(t => t.name === u.name)
        let out: any
        try { out = t ? await t.execute(u.input) : { error: "unknown tool" } } catch (e: any) { out = { error: String(e?.message ?? e) } }
        return { type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out).slice(0, 60000) }
      })) })
    }
    return { text, truncated: true }
  }

  const sample = Object.assign((input: string | Msg[], opts?: Opts) => run(input, opts), {
    json: async (prompt: string, opts?: Opts) => {
      const { text } = await run(`${prompt}\n\nReply with JSON only, no prose and no code fences.`, opts)
      const m = text.match(/[[{][\s\S]*[\]}]/)
      if (!m) throw { code: "failed", message: "No JSON in the reply." } as AIError
      try { return JSON.parse(m[0]) } catch { throw { code: "failed", message: "The reply wasn't valid JSON.", text } as AIError }
    },
    limits: async () => ({ images: true }),
  })
  return sample
}
export type AI = ReturnType<typeof makeAI>

/**
 * The AI client: inside Claude, Claude's own `sample` (same call shape, on the viewer's own Claude account); on the
 * hosted site, /api/ai for the signed-in user. null when neither is available (signed out on the hosted site).
 */
export function useAI(): AI | null {
  const { signedIn, sessionLost } = useAuth()
  const [claudeSample, setClaudeSample] = useState<AI | null>(null)
  useEffect(() => {
    let alive = true
    // sample is itself a function, so store it with an updater: setState(fn) would call it
    claudeCapability<AI>("sample").then(s => { if (alive) setClaudeSample(() => s) })
    return () => { alive = false }
  }, [])
  const server = useMemo(() => (signedIn ? makeAI(sessionLost) : null), [signedIn, sessionLost])
  return claudeSample ?? server
}
