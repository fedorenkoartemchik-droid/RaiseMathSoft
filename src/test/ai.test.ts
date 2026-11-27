import { afterEach, describe, expect, it, vi } from "vitest"
import { makeAI } from "@/lib/ai"

describe("AI client", () => {
  afterEach(() => { vi.unstubAllGlobals() })
  it("runs tools in the browser and sends results back until Claude stops", async () => {
    const calls: any[] = []
    const replies = [
      { content: [{ type: "tool_use", id: "t1", name: "get_startup", input: {} }], stop_reason: "tool_use" },
      { content: [{ type: "text", text: "Runway is 20 months." }], stop_reason: "end_turn" },
    ]
    vi.stubGlobal("fetch", async (_u: string, init: any) => { calls.push({ ...JSON.parse(init.body), headers: init.headers }); return new Response(JSON.stringify(replies.shift()), { status: 200 }) })
    const ai = makeAI()
    const tool = { name: "get_startup", description: "d", execute: () => ({ runway: 20 }) }
    const out = await ai("How long?", { tools: [tool] })
    expect(out.text).toBe("Runway is 20 months.")
    expect(calls).toHaveLength(2)
    expect(calls[1].messages.at(-1).content[0]).toMatchObject({ type: "tool_result", tool_use_id: "t1", content: JSON.stringify({ runway: 20 }) })
    expect(calls[0].tools[0]).toMatchObject({ name: "get_startup", input_schema: { type: "object" } })
    expect(calls[0].headers).not.toHaveProperty("Authorization") // the session is an HttpOnly cookie, never a header from JS
  })
  it("maps 401 and 429 to the codes the page expects", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }))
    await expect(makeAI()("hi")).rejects.toMatchObject({ code: "not_granted" })
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: "limit" }), { status: 429 }))
    await expect(makeAI()("hi")).rejects.toMatchObject({ code: "rate_limited", message: "limit" })
  })
  it("tells the page when the session is gone (401), so it can stop showing the user as signed in", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 401 }))
    const lost = vi.fn()
    await expect(makeAI(lost)("hi")).rejects.toMatchObject({ code: "not_granted" })
    expect(lost).toHaveBeenCalledOnce()
  })
  it("parses JSON replies", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ content: [{ type: "text", text: 'Sure: {"a":1}' }], stop_reason: "end_turn" }), { status: 200 }))
    expect(await makeAI().json("give json")).toEqual({ a: 1 })
  })
  it("turns a malformed JSON reply into an AIError the page can show", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ content: [{ type: "text", text: "{headline: oops}" }], stop_reason: "end_turn" }), { status: 200 }))
    await expect(makeAI().json("give json")).rejects.toMatchObject({ code: "failed" })
  })
})
