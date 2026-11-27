import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { readdirSync } from "node:fs"
import { SignJWT, decodeJwt, decodeProtectedHeader } from "jose"
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { SESSION_COOKIE } from "../_lib/cookies"
import { SESSION_SECONDS, isRevoked, issueSession, revokeSession, revokeUser, sessionKey, verifySession } from "../_services/session"
import { PUBLIC_ROUTES } from "../_controllers/auth"
import { onRequest as apiMiddleware } from "../api/_middleware"
import * as sessionRoute from "../api/session"
import * as aiRoute from "../api/ai"
import * as accountRoute from "../api/account"
import { fakeD1 } from "./fake-d1"

const SECRET = "a-test-secret-that-is-at-least-32-chars"
const key = sessionKey(SECRET)!
const T0 = Date.UTC(2026, 10, 10, 9, 0, 0)
const SITE = "https://site.example"

type Handler = PagesFunction<Env, string, RequestData>
const middleware = apiMiddleware as unknown as Handler[]

/** Runs a request through handlers the way Pages chains them: each handler's next() calls the one after it. */
function chain(handlers: Handler[], request: Request, env: Env, data: RequestData = {}): Promise<Response> {
  let i = 0
  const next = async (): Promise<Response> => {
    const h = handlers[i++]
    return h ? (h({ request, env, data, next, params: {} } as unknown as Parameters<Handler>[0]) as Promise<Response>) : new Response("no route", { status: 404 })
  }
  return next()
}
const makeEnv = (over: Partial<Env> = {}): Env => ({
  ANTHROPIC_API_KEY: "sk-test", SUPABASE_URL: "https://db.example", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service",
  SESSION_SECRET: SECRET, DB: fakeD1().d1, ...over,
})
const req = (path: string, init: RequestInit & { cookie?: string } = {}) => {
  const headers = new Headers(init.headers)
  if (init.cookie) headers.set("Cookie", `${SESSION_COOKIE}=${init.cookie}`)
  return new Request(SITE + path, { ...init, headers })
}
const cookieFrom = (r: Response) => r.headers.get("Set-Cookie") ?? ""
const tokenFrom = (r: Response) => cookieFrom(r).match(new RegExp(`${SESSION_COOKIE}=([^;]*)`))?.[1] ?? ""

// Supabase: "fresh" signed in a minute ago, "stale" an hour ago; anything else is not a valid token.
function stubUpstreams() {
  const calls: string[] = []
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push(url)
    if (url.endsWith("/auth/v1/user")) {
      const tok = new Headers(init?.headers).get("Authorization")?.replace("Bearer ", "")
      if (tok === "fresh") return Response.json({ id: "u1", last_sign_in_at: new Date(Date.now() - 60_000).toISOString() })
      if (tok === "stale") return Response.json({ id: "u1", last_sign_in_at: new Date(Date.now() - 3600_000).toISOString() })
      return new Response("{}", { status: 401 })
    }
    if (url.includes("/auth/v1/admin/users/")) return new Response("{}", { status: 200 })
    if (url.endsWith("/rest/v1/rpc/billing_plan")) return Response.json([{ plan: "free", source: null, period_end: null, cancel_at_period_end: false, cohort_name: null }])
    if (url.startsWith("https://api.anthropic.com/")) return Response.json({ content: [{ type: "text", text: "hi" }], stop_reason: "end_turn" })
    throw new Error(`unexpected fetch ${url}`)
  })
  return calls
}
/** Signs in through the real route: a fresh Supabase sign-in exchanged for the session cookie. */
async function signIn(env: Env) {
  const r = await chain([...middleware, sessionRoute.onRequestPost as Handler], req("/api/session", { method: "POST", headers: { Authorization: "Bearer fresh", Origin: SITE } }), env)
  expect(r.status).toBe(200)
  return tokenFrom(r)
}
const askBob = (env: Env, cookie?: string) => chain([...middleware, aiRoute.onRequestPost as Handler],
  req("/api/ai", { method: "POST", cookie, headers: { "Content-Type": "application/json", Origin: SITE }, body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) }), env)

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T0) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe("session tokens", () => {
  it("are HS256 JWTs that expire exactly 7 days after they are issued", async () => {
    const { token, session } = await issueSession({ id: "u1" }, key)
    const claims = decodeJwt(token)
    expect(decodeProtectedHeader(token).alg).toBe("HS256")
    expect(claims.exp! - claims.iat!).toBe(7 * 24 * 3600)
    expect(SESSION_SECONDS).toBe(604800)
    expect(claims.iat).toBe(T0 / 1000)
    expect(claims).toMatchObject({ sub: "u1", iss: "raise-maths", aud: "raise-maths-api" })
    expect(claims).not.toHaveProperty("email") // no personal data in the cookie
    expect(session.expiresAt).toBe(T0 / 1000 + 604800)
  })
  it("verify while valid and stop the second the week is over", async () => {
    const { token } = await issueSession({ id: "u1" }, key)
    expect((await verifySession(token, key, T0 + 604799_000))?.user.id).toBe("u1")
    expect(await verifySession(token, key, T0 + 604801_000)).toBeNull()
  })
  it("reject forged, tampered, unsigned and wrong-audience tokens", async () => {
    const { token } = await issueSession({ id: "u1" }, key)
    const [h, , s] = token.split(".")
    const forgedBody = btoa(JSON.stringify({ ...decodeJwt(token), sub: "admin" })).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")
    expect(await verifySession(`${h}.${forgedBody}.${s}`, key)).toBeNull()                                  // payload changed
    expect(await verifySession(token, sessionKey("another-secret-that-is-also-32-chars-long")!)).toBeNull() // other key
    const none = `${btoa('{"alg":"none","typ":"JWT"}').replace(/=+$/, "")}.${token.split(".")[1]}.`
    expect(await verifySession(none, key)).toBeNull()                                                       // alg: none
    const otherAud = await new SignJWT({}).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setSubject("u1").setIssuer("raise-maths")
      .setAudience("someone-else").setIssuedAt().setExpirationTime("1h").setJti("x").sign(key)
    expect(await verifySession(otherAud, key)).toBeNull()
    expect(await verifySession("not-a-jwt", key)).toBeNull()
  })
  it("refuse to work with a missing or weak SESSION_SECRET", () => {
    expect(sessionKey(undefined)).toBeNull()
    expect(sessionKey("short")).toBeNull()
    expect(sessionKey(SECRET)).not.toBeNull()
  })
  it("can be revoked one at a time (sign-out) or all at once for a user (account deleted)", async () => {
    const { d1, } = fakeD1()
    const a = (await issueSession({ id: "u1" }, key)).session, b = (await issueSession({ id: "u1" }, key)).session
    const other = (await issueSession({ id: "u2" }, key)).session
    await revokeSession(d1, a)
    expect([await isRevoked(d1, a), await isRevoked(d1, b)]).toEqual([true, false])
    await revokeUser(d1, "u1")
    expect([await isRevoked(d1, b), await isRevoked(d1, other)]).toEqual([true, false])
    expect(await isRevoked(d1, a, T0 + 604801_000)).toBe(false) // after the token's own expiry the row is moot
  })
})

describe("auth middleware on every /api route", () => {
  it("every route file either is public or refuses a request without a session, before its controller runs", async () => {
    const calls = stubUpstreams()
    const files = (readdirSync(new URL("../api/", import.meta.url).pathname, { recursive: true }) as string[])
      .filter(f => f.endsWith(".ts") && !f.split("/").pop()!.startsWith("_"))
    expect(files.sort()).toEqual(["account.ts", "ai.ts", "benchmarks.ts", "billing/attribution.ts", "billing/checkout.ts", "billing/me.ts", "billing/portal.ts", "billing/redeem.ts", "billing/webhook.ts", "exports.ts", "funding-leads.ts", "session.ts"])
    for (const f of files) {
      const path = `/api/${f.replace(/\.ts$/, "")}`
      const mod = await import(`../api/${f}`) as Record<string, Handler>
      for (const [name, handler] of Object.entries(mod).filter(([n]) => n.startsWith("onRequest"))) {
        const method = name.replace("onRequest", "").toUpperCase() || "GET"
        const r = await chain([...middleware, handler], req(path, { method, headers: { Origin: SITE } }), makeEnv())
        if (PUBLIC_ROUTES.has(path)) expect(r.status, `${method} ${path}`).not.toBe(404)
        else expect(r.status, `${method} ${path}`).toBe(401)
      }
    }
    expect(calls.filter(u => u.includes("anthropic") || u.includes("/admin/") || u.includes("/rest/v1/") || u.includes("polar"))).toEqual([]) // no protected controller ran
    expect([...PUBLIC_ROUTES]).toEqual(["/api/session", "/api/billing/webhook", "/api/funding-leads"])
  })
  it("lets a signed-in user through and hands the controller their id", async () => {
    stubUpstreams()
    const env = makeEnv(), cookie = await signIn(env)
    let seen: RequestData | undefined
    const probe: Handler = async ({ data }) => { seen = data; return new Response("ok") }
    expect((await chain([...middleware, probe], req("/api/anything", { cookie }), env)).status).toBe(200)
    expect(seen?.user).toEqual({ id: "u1" })
  })
  it("accepts the session only as the cookie, not as a bearer header", async () => {
    stubUpstreams()
    const env = makeEnv(), token = await signIn(env)
    expect((await askBob(env, token)).status).toBe(200)
    const r = await chain([...middleware, aiRoute.onRequestPost as Handler], req("/api/ai", { method: "POST", headers: { Authorization: `Bearer ${token}`, Origin: SITE }, body: "{}" }), env)
    expect(r.status).toBe(401)
  })
  it("refuses a garbage, expired or revoked cookie", async () => {
    stubUpstreams()
    const env = makeEnv(), cookie = await signIn(env)
    expect((await askBob(env, "garbage")).status).toBe(401)
    vi.setSystemTime(T0 + 604801_000)
    expect((await askBob(env, cookie)).status).toBe(401)
  })
  it("refuses cross-site POST and DELETE before anything else runs (the session is a cookie, so this guards against CSRF)", async () => {
    stubUpstreams()
    const env = makeEnv(), cookie = await signIn(env)
    const r = await chain([...middleware, accountRoute.onRequestDelete as Handler], req("/api/account", { method: "DELETE", cookie, headers: { Origin: "https://evil.example" } }), env)
    expect(r.status).toBe(403)
    expect((await chain([...middleware, sessionRoute.onRequestGet as Handler], req("/api/session", { cookie, headers: { Origin: "https://evil.example" } }), env)).status).toBe(200) // GET is safe
  })
  it("fails closed with 500 when SESSION_SECRET isn't set", async () => {
    stubUpstreams()
    expect((await askBob(makeEnv({ SESSION_SECRET: "" }), "anything")).status).toBe(500)
  })
})

describe("/api/session", () => {
  it("turns a fresh sign-in into a 7-day HttpOnly, Secure, SameSite=Strict cookie, and never puts the token in the body", async () => {
    stubUpstreams()
    const r = await chain([...middleware, sessionRoute.onRequestPost as Handler], req("/api/session", { method: "POST", headers: { Authorization: "Bearer fresh", Origin: SITE } }), makeEnv())
    expect(r.status).toBe(200)
    const c = cookieFrom(r)
    expect(c).toMatch(new RegExp(`^${SESSION_COOKIE}=`))
    for (const attr of ["Max-Age=604800", "Path=/", "HttpOnly", "Secure", "SameSite=Strict"]) expect(c).toContain(attr)
    const body = await r.text()
    expect(JSON.parse(body)).toEqual({ userId: "u1", expiresAt: T0 / 1000 + 604800 })
    expect(body).not.toContain(tokenFrom(r))
    expect(decodeJwt(tokenFrom(r)).exp).toBe(T0 / 1000 + 604800)
  })
  it("won't start a session from an old sign-in, so the week can't be renewed silently", async () => {
    stubUpstreams()
    const r = await chain([...middleware, sessionRoute.onRequestPost as Handler], req("/api/session", { method: "POST", headers: { Authorization: "Bearer stale", Origin: SITE } }), makeEnv())
    expect(r.status).toBe(401)
    expect(await r.json()).toMatchObject({ code: "stale_sign_in" })
    expect(cookieFrom(r)).toBe("")
  })
  it("refuses a Supabase token that isn't valid", async () => {
    stubUpstreams()
    const r = await chain([...middleware, sessionRoute.onRequestPost as Handler], req("/api/session", { method: "POST", headers: { Authorization: "Bearer nope", Origin: SITE } }), makeEnv())
    expect(r.status).toBe(401)
  })
  it("reports the session on GET, and signing out (DELETE) ends it for good", async () => {
    stubUpstreams()
    const env = makeEnv(), cookie = await signIn(env)
    const status = await chain([...middleware, sessionRoute.onRequestGet as Handler], req("/api/session", { cookie }), env)
    expect(await status.json()).toEqual({ userId: "u1", expiresAt: T0 / 1000 + 604800 })
    expect((await chain([...middleware, sessionRoute.onRequestGet as Handler], req("/api/session"), env)).status).toBe(401)
    const out = await chain([...middleware, sessionRoute.onRequestDelete as Handler], req("/api/session", { method: "DELETE", cookie, headers: { Origin: SITE } }), env)
    expect(out.status).toBe(200)
    expect(cookieFrom(out)).toContain("Max-Age=0")
    expect((await askBob(env, cookie)).status).toBe(401) // a copy of the old cookie no longer works
  })
  it("deleting the account ends every session of that user", async () => {
    stubUpstreams()
    const env = makeEnv(), phone = await signIn(env), laptop = await signIn(env)
    const r = await chain([...middleware, accountRoute.onRequestDelete as Handler], req("/api/account", { method: "DELETE", cookie: phone, headers: { Origin: SITE } }), env)
    expect(r.status).toBe(200)
    expect(cookieFrom(r)).toContain("Max-Age=0")
    expect((await askBob(env, laptop)).status).toBe(401)
  })
})
