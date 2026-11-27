import { afterEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"
import { appSessionFor, needsSupabaseNow } from "@/lib/auth"

const supabaseSession = { access_token: "sb-access-token" } as Session
type Call = { url: string; method: string; auth: string | null }

/** Stubs /api/session: GET answers `get`, POST answers `post` (a status, or "throw" for a network error). */
function stubSession(get: number | "throw", post: number | "throw" = 500) {
  const calls: Call[] = []
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET"
    calls.push({ url, method, auth: new Headers(init.headers).get("Authorization") })
    const status = method === "POST" ? post : get
    if (status === "throw") throw new TypeError("network down")
    return status === 200 ? Response.json({ userId: "u1", expiresAt: 1_800_000_000 }) : new Response("{}", { status })
  })
  return calls
}

afterEach(() => { vi.unstubAllGlobals() })

describe("app session sync (browser side of /api/session)", () => {
  it("keeps the current session while its cookie is valid, without starting a new one", async () => {
    const calls = stubSession(200)
    expect(await appSessionFor(supabaseSession)).toEqual({ kind: "ok", app: { userId: "u1", expiresAt: 1_800_000_000 } })
    expect(calls).toEqual([{ url: "/api/session", method: "GET", auth: null }]) // the cookie travels by itself
  })
  it("starts a session from a fresh sign-in, sending Supabase's token only to the exchange", async () => {
    const calls = stubSession(401, 200)
    expect((await appSessionFor(supabaseSession)).kind).toBe("ok")
    expect(calls.map(c => [c.method, c.auth])).toEqual([["GET", null], ["POST", "Bearer sb-access-token"]])
  })
  it("reports the session as ended when the sign-in is too old to start one (after the week)", async () => {
    stubSession(401, 401)
    expect(await appSessionFor(supabaseSession)).toEqual({ kind: "ended" })
  })
  it("reports no session, to retry later, when it can't start one right now", async () => {
    stubSession(401, 503)
    expect(await appSessionFor(supabaseSession)).toEqual({ kind: "none" })
    stubSession(401, "throw")
    expect(await appSessionFor(supabaseSession)).toEqual({ kind: "none" })
  })
  it("changes nothing when it can't even ask (offline, rate-limited, server error)", async () => {
    for (const get of ["throw", 429, 503] as const) {
      const calls = stubSession(get)
      expect(await appSessionFor(supabaseSession)).toEqual({ kind: "unknown" })
      expect(calls.filter(c => c.method === "POST")).toEqual([]) // never trades a token it couldn't check against
    }
  })
})

describe("needsSupabaseNow (supabase-js loads only when needed)", () => {
  const store = (...keys: string[]) => ({ length: keys.length, key: (i: number) => keys[i] ?? null })
  const loc = (search = "", hash = "") => ({ search, hash })
  it("loads for a stored Supabase session", () => {
    expect(needsSupabaseNow(loc(), store("theme", "sb-abcd-auth-token"))).toBe(true)
  })
  it("loads on the way back from a sign-in link", () => {
    expect(needsSupabaseNow(loc("?code=xyz"), store())).toBe(true)
    expect(needsSupabaseNow(loc("?error_description=expired"), store())).toBe(true)
    expect(needsSupabaseNow(loc("", "#access_token=abc"), store())).toBe(true)
  })
  it("doesn't load for a first-time visitor", () => {
    expect(needsSupabaseNow(loc("?utm_source=linkedin"), store("theme"))).toBe(false)
    // a link sent but not yet clicked leaves only the PKCE verifier: nothing to restore yet
    expect(needsSupabaseNow(loc(), store("sb-abcd-auth-token-code-verifier"))).toBe(false)
    expect(needsSupabaseNow(loc(), null)).toBe(false)
  })
})
