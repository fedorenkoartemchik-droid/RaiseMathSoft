import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { chat } from "../_controllers/ai"
import { remove } from "../_controllers/account"
import { fakeD1 } from "./fake-d1"

const T0 = Date.UTC(2026, 10, 9, 12, 0, 10) // 12:00:10 UTC, frozen so no test straddles a window boundary

const makeEnv = (over: Partial<Env> = {}): Env => ({
  ANTHROPIC_API_KEY: "sk-test", SUPABASE_URL: "https://db.example", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service",
  SESSION_SECRET: "a-test-secret-that-is-at-least-32-chars", DB: fakeD1().d1, ...over,
})
// Anthropic and Supabase's admin API answer with whatever the test sets. Sign-in itself is the middleware's job
// (functions/_test/session.test.ts); here `run` plays its part: "good" is user u1, "good-<id>" is user <id>.
function stubUpstreams(claude: () => Response | Promise<Response> = () => Response.json({ content: [{ type: "text", text: "hi" }], stop_reason: "end_turn" })) {
  const calls: { url: string; init?: RequestInit }[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, init })
    if (url.endsWith("/auth/v1/user")) {
      const tok = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "") ?? ""
      return tok === "good" ? Response.json({ id: "u1" }) : tok.startsWith("good-") ? Response.json({ id: tok.slice(5) }) : new Response("{}", { status: 401 })
    }
    if (url.includes("/auth/v1/admin/users/")) return new Response("{}", { status: 200 })
    if (url.endsWith("/rest/v1/rpc/billing_plan")) {
      if (supabaseDown) return new Response("{}", { status: 503 })
      const u = JSON.parse(String(init?.body)).p_user as string
      return Response.json([plans.get(u) ?? { plan: "free", source: null, period_end: null, cancel_at_period_end: false, cohort_name: null }])
    }
    if (url.startsWith("https://api.anthropic.com/")) return claude()
    throw new Error(`unexpected fetch ${url}`)
  })
  return calls
}
const post = (body: unknown, token = "good", ip = "203.0.113.7") => new Request("https://site.example/api/ai", {
  method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "CF-Connecting-IP": ip },
  body: typeof body === "string" ? body : JSON.stringify(body),
})
const hi = { messages: [{ role: "user", content: "hi" }] }
function userFor(request: Request): RequestData["user"] {
  const tok = request.headers.get("Authorization")?.replace("Bearer ", "") ?? ""
  return tok === "good" ? { id: "u1" } : tok.startsWith("good-") ? { id: tok.slice(5) } : undefined
}
const run = (handler: PagesFunction<Env, string, RequestData>, request: Request, env: Env) =>
  handler({ request, env, data: { user: userFor(request) } } as unknown as Parameters<PagesFunction<Env, string, RequestData>>[0]) as Promise<Response>
const errorOf = async (r: Response) => ((await r.json()) as { error: string }).error
const claudeCalls = (calls: { url: string }[]) => calls.filter(c => c.url.includes("anthropic")).length

// Plans as public.billing_plan answers them. u1 is a Pro subscriber unless a test says otherwise.
const PRO = { plan: "pro", source: "subscription", period_end: "2026-12-09T00:00:00Z", cancel_at_period_end: false, cohort_name: null }
let plans = new Map<string, typeof PRO>()
let supabaseDown = false
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T0); plans = new Map([["u1", PRO]]); supabaseDown = false })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe("POST /api/ai controller", () => {
  it("refuses a request that reaches it without a signed-in user, and never calls Claude", async () => {
    const calls = stubUpstreams()
    const r = await run(chat, post(hi, "bad"), makeEnv())
    expect(r.status).toBe(401)
    expect(claudeCalls(calls)).toBe(0)
  })
  it("rejects bad JSON and empty conversations", async () => {
    stubUpstreams()
    expect((await run(chat, post("{nope"), makeEnv())).status).toBe(400)
    expect((await run(chat, post({ messages: [] }), makeEnv())).status).toBe(400)
    expect((await run(chat, post("null"), makeEnv())).status).toBe(400)
  })
  it("relays to Claude with the server's key, model and system prompt, trimming what the browser sends", async () => {
    const calls = stubUpstreams()
    const messages = Array.from({ length: 45 }, (_, i) => ({ role: "user", content: `m${i}` }))
    const tools = Array.from({ length: 10 }, (_, i) => ({ name: `t${i}`, description: "", input_schema: { type: "object" } }))
    const r = await run(chat, post({ messages, tools }), makeEnv({ ANTHROPIC_MODEL: "claude-test" }))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ content: [{ type: "text", text: "hi" }], stop_reason: "end_turn" })
    const sent = calls.find(c => c.url.includes("anthropic"))!
    expect(new Headers(sent.init?.headers).get("x-api-key")).toBe("sk-test")
    const body = JSON.parse(String(sent.init?.body))
    expect(body.model).toBe("claude-test")
    expect(body.system).toMatch(/^You are Bob/)
    expect(body.messages).toHaveLength(40)
    expect(body.messages[0].content).toBe("m5")
    expect(body.tools).toHaveLength(10)
  })
  it("refuses what Raise Maths never sends (server tools, too many tools, other block types) without calling Claude", async () => {
    const calls = stubUpstreams()
    const env = makeEnv()
    const bad = [
      { ...hi, tools: [{ type: "web_search_20250305", name: "web_search" }] },
      { ...hi, tools: Array.from({ length: 11 }, (_, i) => ({ name: `t${i}`, description: "", input_schema: { type: "object" } })) },
      { messages: [{ role: "user", content: [{ type: "document", source: { type: "url", url: "https://x.example/a.pdf" } }] }] },
    ]
    for (const b of bad) expect((await run(chat, post(b), env)).status).toBe(400)
    expect(calls.some(c => c.url.includes("anthropic"))).toBe(false)
    expect((await run(chat, post(hi), env)).status).toBe(200)   // and refused requests didn't use up any limit
  })
  it("maps Claude's errors: rate limit to 429, anything else (network included) to 502", async () => {
    stubUpstreams(() => new Response("{}", { status: 429 }))
    expect((await run(chat, post(hi), makeEnv())).status).toBe(429)
    stubUpstreams(() => new Response("{}", { status: 500 }))
    expect((await run(chat, post(hi), makeEnv())).status).toBe(502)
    stubUpstreams(() => { throw new TypeError("network down") })
    expect((await run(chat, post(hi), makeEnv())).status).toBe(502)
  })
})

describe("POST /api/ai rate limits", () => {
  it("stops a user at the daily limit until midnight UTC, without calling Claude", async () => {
    const calls = stubUpstreams()
    const env = makeEnv({ AI_DAILY_LIMIT: "2" })
    expect((await run(chat, post(hi), env)).status).toBe(200)
    expect((await run(chat, post(hi), env)).status).toBe(200)
    const third = await run(chat, post(hi), env)
    expect(third.status).toBe(429)
    expect(third.headers.get("Retry-After")).toBe(String(12 * 3600 - 10)) // 11h 59m 50s to midnight
    expect(await errorOf(third)).toMatch(/today's 2 AI calls/)
    expect(claudeCalls(calls)).toBe(2)
  })
  it("gives free users the smaller daily allowance and says Pro raises it", async () => {
    const calls = stubUpstreams()
    const env = makeEnv({ AI_FREE_DAILY_LIMIT: "2", AI_DAILY_LIMIT: "5" })
    for (let i = 0; i < 2; i++) expect((await run(chat, post(hi, "good-free1"), env)).status).toBe(200)
    const r = await run(chat, post(hi, "good-free1"), env)
    expect(r.status).toBe(429)
    expect(await errorOf(r)).toMatch(/today's 2 AI calls.*Pro raises/)
    for (let i = 0; i < 5; i++) expect((await run(chat, post(hi), env)).status).toBe(200)   // u1 is Pro
    expect((await run(chat, post(hi), env)).status).toBe(429)
    expect(claudeCalls(calls)).toBe(7)
  })
  it("if the plan can't be read, Bob keeps working on the free allowance", async () => {
    stubUpstreams()
    supabaseDown = true
    const env = makeEnv({ AI_FREE_DAILY_LIMIT: "1", AI_DAILY_LIMIT: "5" })
    expect((await run(chat, post(hi), env)).status).toBe(200)
    expect((await run(chat, post(hi), env)).status).toBe(429)
  })
  it("limits bursts per user to 12 calls a minute, without slowing anyone else", async () => {
    stubUpstreams()
    const env = makeEnv()
    for (let i = 0; i < 12; i++) expect((await run(chat, post(hi), env)).status).toBe(200)
    const r = await run(chat, post(hi), env)
    expect(r.status).toBe(429)
    expect(await errorOf(r)).toMatch(/up to 12 calls a minute/)
    expect(r.headers.get("Retry-After")).toBe("50")
    expect((await run(chat, post(hi, "good-u2"), env)).status).toBe(200)
    vi.setSystemTime(T0 + 60_000)
    expect((await run(chat, post(hi), env)).status).toBe(200)
  })
  it("caps one network's daily calls, so making more free accounts doesn't help", async () => {
    stubUpstreams()
    const env = makeEnv({ AI_NETWORK_DAILY_LIMIT: "3" })
    for (const u of ["a", "b", "c"]) expect((await run(chat, post(hi, `good-${u}`), env)).status).toBe(200)
    const r = await run(chat, post(hi, "good-d"), env)
    expect(r.status).toBe(429)
    expect(await errorOf(r)).toMatch(/Your network has used today's 3/)
    expect((await run(chat, post(hi, "good-d", "198.51.100.1"), env)).status).toBe(200)
  })
  it("has a daily ceiling for everyone together", async () => {
    stubUpstreams()
    const env = makeEnv({ AI_GLOBAL_DAILY_LIMIT: "2" })
    expect((await run(chat, post(hi, "good-a", "198.51.100.1"), env)).status).toBe(200)
    expect((await run(chat, post(hi, "good-b", "198.51.100.2"), env)).status).toBe(200)
    const r = await run(chat, post(hi, "good-c", "198.51.100.3"), env)
    expect(r.status).toBe(429)
    expect(await errorOf(r)).toMatch(/limit for everyone/)
  })
  it("doesn't count malformed requests against the day", async () => {
    stubUpstreams()
    const env = makeEnv({ AI_DAILY_LIMIT: "1" })
    for (let i = 0; i < 5; i++) expect((await run(chat, post("{nope"), env)).status).toBe(400)
    expect((await run(chat, post(hi), env)).status).toBe(200)
  })
  it("answers 503 and never calls Claude when the counters can't be reached", async () => {
    const calls = stubUpstreams()
    const f = fakeD1(); f.setDown(true)
    const r = await run(chat, post(hi), makeEnv({ DB: f.d1 }))
    expect(r.status).toBe(503)
    expect(r.headers.get("Retry-After")).toBe("30")
    expect(claudeCalls(calls)).toBe(0)
  })
})

describe("DELETE /api/account controller", () => {
  const del = (token?: string) => new Request("https://site.example/api/account", { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} })
  beforeEach(() => { plans.delete("u1") })   // a free user unless the test says otherwise
  it("won't delete an account whose subscription would keep charging; a cancelled one is fine", async () => {
    const calls = stubUpstreams()
    plans.set("u1", PRO)
    const r = await run(remove, del("good"), makeEnv())
    expect(r.status).toBe(409)
    expect(calls.some(c => c.url.includes("/admin/users/"))).toBe(false)
    plans.set("u1", { ...PRO, cancel_at_period_end: true })
    expect((await run(remove, del("good"), makeEnv())).status).toBe(200)
  })
  it("fails closed when the subscription can't be checked", async () => {
    const calls = stubUpstreams()
    supabaseDown = true
    expect((await run(remove, del("good"), makeEnv())).status).toBe(503)
    expect(calls.some(c => c.url.includes("/admin/users/"))).toBe(false)
  })
  it("deletes the signed-in user with the service-role key", async () => {
    const calls = stubUpstreams()
    const r = await run(remove, del("good"), makeEnv())
    expect(r.status).toBe(200)
    const d = calls.find(c => c.url.includes("/admin/users/"))!
    expect(d.url).toBe("https://db.example/auth/v1/admin/users/u1")
    expect(new Headers(d.init?.headers).get("Authorization")).toBe("Bearer service")
  })
  it("refuses a request that reaches it without a signed-in user", async () => {
    stubUpstreams()
    expect((await run(remove, del(), makeEnv())).status).toBe(401)
  })
  it("allows 3 attempts an hour per user, and the 4th never reaches Supabase's admin API", async () => {
    const calls = stubUpstreams()
    const env = makeEnv()
    for (let i = 0; i < 3; i++) expect((await run(remove, del("good"), env)).status).toBe(200)
    const r = await run(remove, del("good"), env)
    expect(r.status).toBe(429)
    expect(await errorOf(r)).toBe("Too many attempts. Try again in 60 minutes.")
    expect(calls.filter(c => c.url.includes("/admin/users/"))).toHaveLength(3)
  })
})
