import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { create } from "../_controllers/leads"
import { parseLead } from "../_lib/lead-request"
import { LEAD_KEEP_SECONDS, leadNumbers } from "../_services/leads"
import { LEAD_CONSENT_VERSION } from "../../src/lib/lead-consent"
import { fakeD1 } from "./fake-d1"

const T0 = Date.UTC(2026, 10, 23, 12, 0, 10)
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(T0) })
afterEach(() => { vi.useRealTimers() })

const inputs = { ageMonths: 14, capital: 20_000, ownFunds: 60_000, equity: 150_000, pre: 1_500_000, budget: 300_000, young: true, tech: true, phd: false }
const good = { name: "Ana Ruiz", email: "Ana@Example.com", company: "Acme SL", lang: "es", consent: true, consentVersion: LEAD_CONSENT_VERSION, inputs }
const setup = () => { const db = fakeD1(); return { db, env: { DB: db.d1 } as unknown as Env } }
const send = (env: Env, body: unknown, ip = "203.0.113.7") => create({
  request: new Request("https://site.example/api/funding-leads", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip }, body: typeof body === "string" ? body : JSON.stringify(body) }),
  env, data: {},
} as unknown as Parameters<PagesFunction<Env, string, RequestData>>[0]) as Promise<Response>
const leads = (db: ReturnType<typeof fakeD1>) => db.query("SELECT * FROM funding_leads ORDER BY created_at")

describe("POST /api/funding-leads", () => {
  it("stores a request with the server's own numbers, the consent version and a 12-month expiry", async () => {
    const { db, env } = setup()
    // the page claims a bigger loan than the inputs give; the server ignores it
    const r = await send(env, { ...good, enisa: 9_999_999, neotec: 9_999_999 })
    expect(r.status).toBe(201)
    const [row] = leads(db)
    expect(row).toMatchObject({ name: "Ana Ruiz", email: "ana@example.com", company: "Acme SL", lang: "es", line: "startups", enisa: 210_000, neotec: 210_000, status: "new", partner: null, consent_version: LEAD_CONSENT_VERSION })
    expect(row.consent_at).toBe(Math.floor(T0 / 1000))
    expect(Number(row.expires_at) - Number(row.created_at)).toBe(LEAD_KEEP_SECONDS)
    expect(JSON.parse(String(row.inputs))).toEqual(inputs)
  })
  it("refuses without the consent box, or with an old consent wording", async () => {
    const { db, env } = setup()
    expect((await send(env, { ...good, consent: false })).status).toBe(400)
    expect((await send(env, { ...good, consent: "yes" })).status).toBe(400)
    expect((await send(env, { ...good, consentVersion: "2020-01-01" })).status).toBe(400)
    expect(leads(db)).toEqual([])
  })
  it("refuses bad names, emails, companies, numbers and oversized bodies", async () => {
    const { db, env } = setup()
    for (const bad of [{ name: "" }, { email: "not-an-email" }, { email: "a@b" }, { company: "" }, { inputs: { ...inputs, ownFunds: "60000" } }, { inputs: { ...inputs, budget: 1e12 } }, { inputs: { ...inputs, ageMonths: -1 } }, { inputs: null }])
      expect((await send(env, { ...good, ...bad })).status, JSON.stringify(bad)).toBe(400)
    expect((await send(env, "{not json")).status).toBe(400)
    expect((await send(env, { ...good, name: "x".repeat(5000) })).status).toBe(413)
    expect(leads(db)).toEqual([])
  })
  it("strips markup and control characters from what it stores", async () => {
    const { db, env } = setup()
    await send(env, { ...good, name: "Ana <script>alert(1)</script>\n Ruiz", company: "Acme\u0000 SL" })
    expect(leads(db)[0]).toMatchObject({ name: "Ana script alert(1) /script Ruiz", company: "Acme SL" })
  })
  it("answers a filled honeypot as if it worked and stores nothing", async () => {
    const { db, env } = setup()
    const r = await send(env, { ...good, website: "https://spam.example" })
    expect(r.status).toBe(200)
    expect(leads(db)).toEqual([])
  })
  it("refuses when the numbers give no loan and no grant", async () => {
    const { db, env } = setup()
    const r = await send(env, { ...good, inputs: { ...inputs, ownFunds: 5_000, equity: 0, tech: false, young: false } })
    expect(r.status).toBe(422)
    expect(leads(db)).toEqual([])
  })
  it("limits one email to 2 a day and one network to 5 a day", async () => {
    const { db, env } = setup()
    expect((await send(env, good)).status).toBe(201)
    expect((await send(env, good)).status).toBe(201)
    const third = await send(env, good)
    expect(third.status).toBe(429)
    expect(third.headers.get("Retry-After")).toBeTruthy()
    for (const n of [1, 2, 3]) expect((await send(env, { ...good, email: `f${n}@example.com` })).status).toBe(201)
    expect((await send(env, { ...good, email: "f4@example.com" })).status).toBe(429)          // 6th from this network
    expect((await send(env, { ...good, email: "f4@example.com" }, "198.51.100.9")).status).toBe(201)
    expect(leads(db).length).toBe(6)
  })
  it("fails closed when the database is down", async () => {
    const { db, env } = setup()
    db.setDown(true)
    expect((await send(env, good)).status).toBe(503)
  })
  it("deletes requests older than 12 months when a new one arrives", async () => {
    const { db, env } = setup()
    await send(env, good)
    vi.setSystemTime(T0 + (LEAD_KEEP_SECONDS + 60) * 1000)
    await send(env, { ...good, email: "new@example.com" })
    expect(leads(db).map(r => r.email)).toEqual(["new@example.com"])
  })
})

describe("lead maths and parsing", () => {
  it("matches the planner: 60k own funds + 150k round → 210k ENISA; 300k Neotec budget → 210k", () => {
    expect(leadNumbers(inputs)).toEqual({ line: "startups", enisa: 210_000, neotec: 210_000 })
    expect(leadNumbers({ ...inputs, ownFunds: 30_000, equity: 0 })).toMatchObject({ line: "startups", enisa: 30_000 }) // Jóvenes Emprendedores no longer listed by ENISA
  })
  it("defaults the language to English and lower-cases the email", () => {
    const p = parseLead(JSON.stringify({ ...good, lang: "fr" }))
    expect(p.ok && p.lead.lang).toBe("en")
    expect(p.ok && p.lead.email).toBe("ana@example.com")
  })
})
