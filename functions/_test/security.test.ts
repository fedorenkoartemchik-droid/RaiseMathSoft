import { afterEach, describe, expect, it, vi } from "vitest"
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { API_SECURITY_HEADERS } from "../_lib/security"
import { onRequest as apiMiddleware } from "../api/_middleware"
import * as sessionRoute from "../api/session"
import * as aiRoute from "../api/ai"
import { fakeD1 } from "./fake-d1"

type Handler = PagesFunction<Env, string, RequestData>
const middleware = apiMiddleware as unknown as Handler[]
const SITE = "https://site.example"

function chain(handlers: Handler[], request: Request, env: Env): Promise<Response> {
  let i = 0
  const next = async (): Promise<Response> => {
    const h = handlers[i++]
    return h ? (h({ request, env, data: {}, next, params: {} } as unknown as Parameters<Handler>[0]) as Promise<Response>) : new Response("no route", { status: 404 })
  }
  return next()
}
const makeEnv = (over: Partial<Env> = {}): Env => ({
  ANTHROPIC_API_KEY: "sk", SUPABASE_URL: "https://db.example", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service",
  SESSION_SECRET: "a-test-secret-that-is-at-least-32-chars", DB: fakeD1().d1, ...over,
})
const expectSecure = (r: Response, label: string) => {
  for (const [k, v] of Object.entries(API_SECURITY_HEADERS)) expect(r.headers.get(k), `${label}: ${k}`).toBe(v)
}

afterEach(() => { vi.unstubAllGlobals() })

describe("security headers on every /api response", () => {
  it("are a lockdown policy: JSON never runs or renders anything", () => {
    expect(API_SECURITY_HEADERS["Content-Security-Policy"]).toBe("default-src 'none'; frame-ancestors 'none'")
    expect(API_SECURITY_HEADERS["X-Content-Type-Options"]).toBe("nosniff")
  })
  it("are on every kind of answer: 401, 403, 429, 200, and when the counters are down (503)", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ id: "u1", last_sign_in_at: new Date().toISOString() }))
    const env = makeEnv()
    expectSecure(await chain([...middleware, aiRoute.onRequestPost as Handler], new Request(`${SITE}/api/ai`, { method: "POST", headers: { Origin: SITE } }), env), "401")
    expectSecure(await chain([...middleware, aiRoute.onRequestPost as Handler], new Request(`${SITE}/api/ai`, { method: "POST", headers: { Origin: "https://evil.example" } }), env), "403")
    let last = new Response()
    for (let i = 0; i < 31; i++) last = await chain([...middleware, aiRoute.onRequestPost as Handler], new Request(`${SITE}/api/ai`, { method: "POST", headers: { Origin: SITE, "CF-Connecting-IP": "203.0.113.9" } }), env)
    expect(last.status).toBe(429)
    expectSecure(last, "429")
    const signedIn = await chain([...middleware, sessionRoute.onRequestPost as Handler], new Request(`${SITE}/api/session`, { method: "POST", headers: { Origin: SITE, Authorization: "Bearer t" } }), env)
    expect(signedIn.status).toBe(200)
    expectSecure(signedIn, "200")
    expect(signedIn.headers.get("Set-Cookie")).toMatch(/^__Host-rm_session=/) // the route's own headers survive
    const down = fakeD1(); down.setDown(true)
    expectSecure(await chain([...middleware, sessionRoute.onRequestGet as Handler], new Request(`${SITE}/api/session`), makeEnv({ DB: down.d1 })), "503")
  })
})
