import { describe, expect, it, vi } from "vitest"
import { hit, type Rule } from "../_services/rateLimit"
import { networkOf } from "../_lib/http"
import { positiveInt } from "../_lib/limits"
import { networkLimit } from "../_controllers/network-limit"
import type { Env } from "../_lib/env"
import { fakeD1 } from "./fake-d1"

const T0 = Date.UTC(2026, 10, 9, 12, 0, 10) // 12:00:10 UTC
const rule = (over: Partial<Rule> = {}): Rule => ({ name: "test", subject: "u1", max: 3, per: "minute", ...over })

describe("rate-limit service (D1)", () => {
  it("allows up to the limit in a window, then refuses until the window ends", async () => {
    const { d1 } = fakeD1()
    for (let i = 0; i < 3; i++) expect((await hit(d1, [rule()], T0)).ok).toBe(true)
    expect(await hit(d1, [rule()], T0 + 5_000)).toMatchObject({ ok: false, reason: "limited", retryAfter: 45 })
    expect((await hit(d1, [rule()], Date.UTC(2026, 10, 9, 12, 1, 0))).ok).toBe(true) // next minute
  })

  it("counts each subject separately", async () => {
    const { d1 } = fakeD1()
    for (let i = 0; i < 3; i++) await hit(d1, [rule()], T0)
    expect((await hit(d1, [rule({ subject: "u2" })], T0)).ok).toBe(true)
  })

  it("is all or nothing: a request refused by one rule is not counted against the others", async () => {
    const { d1, rows } = fakeD1()
    const full = rule({ name: "day", max: 1, per: "day" }), burst = rule({ name: "burst", max: 10 })
    expect((await hit(d1, [burst, full], T0)).ok).toBe(true)
    for (let i = 0; i < 5; i++) expect(await hit(d1, [burst, full], T0)).toMatchObject({ ok: false, rule: { name: "day" } })
    expect(rows().map(r => r.hits).sort()).toEqual([1, 1]) // the 5 refused requests counted nowhere
  })

  it("never lets parallel requests past the limit", async () => {
    const { d1, rows } = fakeD1()
    const out = await Promise.all(Array.from({ length: 20 }, () => hit(d1, [rule({ max: 5 }), rule({ name: "other", max: 100 })], T0)))
    expect(out.filter(v => v.ok)).toHaveLength(5)
    expect(rows().find(r => r.key.startsWith("test:"))!.hits).toBe(5)
  })

  it("resets daily windows at midnight UTC", async () => {
    const { d1 } = fakeD1()
    const day = rule({ max: 1, per: "day" })
    expect((await hit(d1, [day], Date.UTC(2026, 10, 9, 23, 59, 0))).ok).toBe(true)
    expect(await hit(d1, [day], Date.UTC(2026, 10, 9, 23, 59, 30))).toMatchObject({ ok: false, retryAfter: 30 })
    expect((await hit(d1, [day], Date.UTC(2026, 10, 10, 0, 0, 1))).ok).toBe(true)
  })

  it("stores hashed subjects, never raw user ids or addresses, and deletes rows whose window has passed", async () => {
    const { d1, rows } = fakeD1()
    await hit(d1, [rule({ subject: "203.0.113.7" })], T0)
    expect(rows()[0].key).not.toContain("203.0.113.7")
    expect(rows()[0].key).toMatch(/^test:[0-9a-f]{24}:\d+$/)
    await hit(d1, [rule({ name: "later" })], T0 + 120_000) // two minutes on: the first row's window is over
    expect(rows().map(r => r.key.split(":")[0])).toEqual(["later"])
  })

  it("fails closed when the database can't be reached", async () => {
    const f = fakeD1()
    f.setDown(true)
    expect(await hit(f.d1, [rule()], T0)).toMatchObject({ ok: false, reason: "unavailable" })
  })
})

describe("config and networks", () => {
  it("reads limits from config without ever turning them off", () => {
    expect([positiveInt("25", 40), positiveInt("forty", 40), positiveInt("0", 40), positiveInt(undefined, 40), positiveInt("7.9", 40)]).toEqual([25, 40, 40, 40, 7])
  })
  it("groups an IPv6 address by its /64 and keeps IPv4 addresses whole", () => {
    expect(networkOf("2001:db8:aa:bb:1:2:3:4")).toBe(networkOf("2001:0db8:00aa:00bb::9"))
    expect(networkOf("2001:db8:aa:bb::1")).not.toBe(networkOf("2001:db8:aa:bc::1"))
    expect(networkOf("203.0.113.7")).toBe("203.0.113.7")
    expect(networkOf("::ffff:203.0.113.7")).toBe("203.0.113.7")
    expect(networkOf("")).toBe("unknown")
  })
})

describe("per-network limit on every /api route (middleware)", () => {
  const env = (d1: D1Database) => ({ DB: d1 } as unknown as Env)
  const call = (d1: D1Database, path: string, ip: string, next = vi.fn(async () => new Response("ok"))) =>
    ({ next, res: networkLimit({ request: new Request(`https://site.example${path}`, { method: "POST", headers: { "CF-Connecting-IP": ip } }), env: env(d1), next } as unknown as Parameters<PagesFunction<Env>>[0]) as Promise<Response> })

  it("lets requests through to the route until the network's limit, then answers 429 with Retry-After", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T0)
    try {
      const { d1 } = fakeD1()
      for (let i = 0; i < 5; i++) expect((await call(d1, "/api/account", "203.0.113.7").res).status).toBe(200)
      const { next, res } = call(d1, "/api/account", "203.0.113.7")
      const r = await res
      expect(r.status).toBe(429)
      expect(r.headers.get("Retry-After")).toBe("50")
      expect(next).not.toHaveBeenCalled()
      expect((await call(d1, "/api/account", "198.51.100.1").res).status).toBe(200) // another network
      expect((await call(d1, "/api/ai", "203.0.113.7").res).status).toBe(200)       // another route has its own budget
    } finally { vi.useRealTimers() }
  })

  it("covers routes that have no policy of their own with the default limit", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T0)
    try {
      const { d1 } = fakeD1()
      const statuses: number[] = []
      for (let i = 0; i < 61; i++) statuses.push((await call(d1, "/api/something-new", "203.0.113.7").res).status)
      expect(statuses.filter(s => s === 200)).toHaveLength(60)
      expect(statuses.at(-1)).toBe(429)
    } finally { vi.useRealTimers() }
  })

  it("can't be dodged by changing the path: variants share their route's budget, unknown paths share one", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T0)
    try {
      const { d1 } = fakeD1()
      // /api/account allows 5 a minute per network, however the path is spelled
      const variants = ["/api/account", "/api/account/", "/API/account", "//api//account", "/api/account/", "/api/Account"]
      const statuses = []
      for (const v of variants) statuses.push((await call(d1, v, "203.0.113.8").res).status)
      expect(statuses).toEqual([200, 200, 200, 200, 200, 429])
      // made-up paths all draw on one shared budget of 60, not 60 each
      const made = []
      for (let i = 0; i < 61; i++) made.push((await call(d1, `/api/made-up-${i}`, "203.0.113.8").res).status)
      expect(made.filter(s => s === 200)).toHaveLength(60)
      expect(made.at(-1)).toBe(429)
    } finally { vi.useRealTimers() }
  })

  it("answers 503 rather than run unmetered when the counters are down", async () => {
    const f = fakeD1(); f.setDown(true)
    const { next, res } = call(f.d1, "/api/ai", "203.0.113.7")
    expect((await res).status).toBe(503)
    expect(next).not.toHaveBeenCalled()
  })
})
