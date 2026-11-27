// Payments: Polar webhooks (signature, mapping, idempotency, retries), checkout and portal, cohort codes, and the paid
// gates on the server (benchmarks, exports). Supabase and Polar are stubbed at fetch; the database rules themselves are
// tested on a real Postgres in supabase/test/billing.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { checkout, me, portal, redeem, webhook } from "../_controllers/billing"
import { spain } from "../_controllers/benchmarks"
import { create as exportsCreate } from "../_controllers/exports"
import { sign, verifyWebhook } from "../_lib/webhook"
import { polarApi } from "../_services/polar"
import { fakeD1 } from "./fake-d1"
import { buildModel, PRESETS } from "../../src/lib/model"
import { cashFlowWorkbook } from "../../src/lib/workbook"

type Handler = PagesFunction<Env, string, RequestData>
const T0 = Date.UTC(2026, 10, 15, 12, 0, 10)
const U1 = "11111111-1111-4111-8111-111111111111"
const U2 = "22222222-2222-4222-8222-222222222222"
const SECRET = "polar_whs_test_secret_value"

const makeEnv = (over: Partial<Env> = {}): Env => ({
  ANTHROPIC_API_KEY: "sk-test", SUPABASE_URL: "https://db.example", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service",
  SESSION_SECRET: "a-test-secret-that-is-at-least-32-chars", DB: fakeD1().d1,
  POLAR_ACCESS_TOKEN: "polar_oat_test", POLAR_WEBHOOK_SECRET: SECRET,
  POLAR_PRODUCT_PRO_MONTH: "prod_month", POLAR_PRODUCT_PRO_YEAR: "prod_year", POLAR_PRODUCT_COHORT: "prod_cohort", ...over,
})

type Call = { url: string; body: any; headers: Headers }
let calls: Call[] = []
let plans: Map<string, string> = new Map()           // user → "pro" (subscription) | "cohort"; absent = free
let rpcFails = new Set<string>()
let joinResult = "joined"
let polar: { checkout?: Response; portal?: Response } = {}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T0)
  calls = []; plans = new Map(); rpcFails = new Set(); joinResult = "joined"; polar = {}
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : null
    calls.push({ url, body, headers: new Headers(init?.headers) })
    const rpc = url.match(/\/rest\/v1\/rpc\/(\w+)$/)?.[1]
    if (rpc) {
      if (rpcFails.has(rpc)) return new Response("{}", { status: 500 })
      if (rpc === "billing_plan") {
        const p = plans.get(body.p_user)
        return Response.json([p ? { plan: "pro", source: p === "cohort" ? "cohort" : "subscription", period_end: "2026-12-15T00:00:00Z", cancel_at_period_end: false, cohort_name: p === "cohort" ? "Lanzadera" : null }
          : { plan: "free", source: null, period_end: null, cancel_at_period_end: false, cohort_name: null }])
      }
      if (rpc === "billing_join_cohort") return Response.json(joinResult)
      if (rpc === "billing_owned_cohorts") return Response.json(body.p_user === U2 ? [{ name: "Lanzadera W27", join_code: "ABCDE12345", seats: 20, used: 3, expires_at: "2027-05-15T12:00:00Z" }] : [])
      if (rpc === "billing_create_cohort") return Response.json("ABCDE12345")
      if (rpc === "billing_record_event") return Response.json(true)
      return new Response(null, { status: 204 })
    }
    if (url.endsWith("/checkouts/")) return polar.checkout ?? Response.json({ url: "https://sandbox.polar.sh/checkout/abc" }, { status: 201 })
    if (url.endsWith("/customer-sessions/")) return polar.portal ?? Response.json({ customer_portal_url: "https://sandbox.polar.sh/portal/xyz" }, { status: 201 })
    throw new Error(`unexpected fetch ${url}`)
  })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

const run = (h: Handler, request: Request, env: Env, user?: string) =>
  h({ request, env, data: { user: user ? { id: user } : undefined } } as unknown as Parameters<Handler>[0]) as Promise<Response>
const rpcs = (name?: string) => calls.filter(c => c.url.includes("/rest/v1/rpc/") && (!name || c.url.endsWith(`/${name}`)))
const post = (path: string, body: unknown) => new Request(`https://raisemaths.example${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
const get = (path: string) => new Request(`https://raisemaths.example${path}`)

async function signed(event: unknown, { id = "msg_1", at = T0, secret = SECRET, sig }: { id?: string; at?: number; secret?: string; sig?: string } = {}) {
  const body = JSON.stringify(event), ts = String(Math.floor(at / 1000))
  const s = sig ?? `v1,${await sign(secret, id, ts, body)}`
  return new Request("https://raisemaths.example/api/billing/webhook", {
    method: "POST", body, headers: { "Content-Type": "application/json", "webhook-id": id, "webhook-timestamp": ts, "webhook-signature": s },
  })
}
const subEvent = (type: string, over: Record<string, unknown> = {}) => ({
  type, timestamp: "2026-11-15T12:00:00Z",
  data: {
    id: "sub_1", status: "active", recurring_interval: "month", current_period_end: "2026-12-15T12:00:00Z", cancel_at_period_end: false,
    customer_id: "cus_1", customer: { id: "cus_1", external_id: U1 }, product_id: "prod_month", amount: 1900, currency: "eur",
    metadata: { user_id: U1, product: "pro_month" }, modified_at: "2026-11-15T11:59:00Z", ...over,
  },
})

describe("webhook signature (Standard Webhooks, as Polar sends them)", () => {
  it("accepts a correctly signed webhook, also among several signatures", async () => {
    const body = "{}", ts = String(Math.floor(T0 / 1000)), good = await sign(SECRET, "m", ts, body)
    const h = (sig: string) => new Headers({ "webhook-id": "m", "webhook-timestamp": ts, "webhook-signature": sig })
    expect(await verifyWebhook(SECRET, h(`v1,${good}`), body, T0)).toEqual({ ok: true, id: "m" })
    expect((await verifyWebhook(SECRET, h(`v1,AAAA v1,${good}`), body, T0)).ok).toBe(true)
  })
  it("refuses a wrong secret, a changed body, a stale or future timestamp, and missing headers", async () => {
    const body = "{}", ts = String(Math.floor(T0 / 1000)), good = await sign(SECRET, "m", ts, body)
    const h = (o: Record<string, string>) => new Headers({ "webhook-id": "m", "webhook-timestamp": ts, "webhook-signature": `v1,${good}`, ...o })
    expect((await verifyWebhook("other-secret", h({}), body, T0)).ok).toBe(false)
    expect((await verifyWebhook(SECRET, h({}), '{"x":1}', T0)).ok).toBe(false)
    expect((await verifyWebhook(SECRET, h({}), body, T0 + 6 * 60_000)).ok).toBe(false)
    expect((await verifyWebhook(SECRET, h({}), body, T0 - 6 * 60_000)).ok).toBe(false)
    expect((await verifyWebhook(SECRET, h({ "webhook-signature": `v2,${good}` }), body, T0)).ok).toBe(false)
    expect((await verifyWebhook(SECRET, new Headers(), body, T0)).ok).toBe(false)
    expect((await verifyWebhook(undefined, h({}), body, T0)).ok).toBe(false)
  })
})

describe("POST /api/billing/webhook", () => {
  it("an unsigned or forged webhook changes nothing", async () => {
    expect((await run(webhook, await signed(subEvent("subscription.active"), { sig: "v1,Zm9yZ2Vk" }), makeEnv())).status).toBe(401)
    expect((await run(webhook, await signed(subEvent("subscription.active"), { secret: "attacker" }), makeEnv())).status).toBe(401)
    expect(rpcs()).toEqual([])
  })
  it("is switched off until the secret is set", async () => {
    expect((await run(webhook, await signed(subEvent("subscription.active")), makeEnv({ POLAR_WEBHOOK_SECRET: undefined }))).status).toBe(503)
    expect(rpcs()).toEqual([])
  })
  it("a subscription event updates the user's plan, then is stored", async () => {
    const r = await run(webhook, await signed(subEvent("subscription.active")), makeEnv())
    expect(r.status).toBe(200)
    expect(rpcs().map(c => c.url.split("/").pop())).toEqual(["billing_apply_subscription", "billing_record_event"])
    expect(rpcs("billing_apply_subscription")[0].body).toEqual({
      p_user: U1, p_subscription: "sub_1", p_customer: "cus_1", p_status: "active", p_interval: "month",
      p_period_end: "2026-12-15T12:00:00Z", p_cancel_at_period_end: false, p_modified_at: "2026-11-15T11:59:00Z",
    })
    expect(rpcs("billing_record_event")[0].body).toMatchObject({ p_id: "msg_1", p_type: "subscription.active", p_user: U1, p_product: "pro_month", p_amount: 1900, p_currency: "eur" })
    expect(rpcs()[0].headers.get("Authorization")).toBe("Bearer service")
  })
  it("finds the user by the customer's external id when the metadata is missing", async () => {
    await run(webhook, await signed(subEvent("subscription.canceled", { metadata: {}, status: "canceled" })), makeEnv())
    expect(rpcs("billing_apply_subscription")[0].body).toMatchObject({ p_user: U1, p_status: "canceled" })
  })
  it("an event for an unknown or malformed user id is only recorded", async () => {
    await run(webhook, await signed(subEvent("subscription.active", { metadata: { user_id: "1 OR 1=1" }, customer: { external_id: null } })), makeEnv())
    expect(rpcs().map(c => c.url.split("/").pop())).toEqual(["billing_record_event"])
    expect(rpcs("billing_record_event")[0].body.p_user).toBeNull()
  })
  it("a paid cohort order creates the cohort with the seats our checkout set, for 6 months", async () => {
    const order = { type: "order.paid", timestamp: "2026-11-15T12:00:00Z", data: {
      id: "ord_1", status: "paid", total_amount: 49000, currency: "eur", product_id: "prod_cohort", created_at: "2026-11-15T12:00:00Z",
      customer: { external_id: U2 }, metadata: { user_id: U2, product: "cohort", cohort_name: "Lanzadera W27", seats: "20" },
    } }
    expect((await run(webhook, await signed(order), makeEnv())).status).toBe(200)
    expect(rpcs("billing_create_cohort")[0].body).toEqual({ p_owner: U2, p_order: "ord_1", p_name: "Lanzadera W27", p_seats: 20, p_expires_at: "2027-05-15T12:00:00.000Z" })
    expect(rpcs("billing_record_event")[0].body).toMatchObject({ p_type: "order.paid", p_order: "ord_1", p_amount: 49000, p_product: "cohort" })
  })
  it("a refunded cohort order ends its seats", async () => {
    await run(webhook, await signed({ type: "order.refunded", data: { id: "ord_1", product_id: "prod_cohort", metadata: { user_id: U2 } } }), makeEnv())
    expect(rpcs("billing_end_cohort")[0].body).toEqual({ p_order: "ord_1" })
  })
  it("answers 500 when Supabase fails, so Polar redelivers; nothing is marked as stored", async () => {
    rpcFails.add("billing_apply_subscription")
    const r = await run(webhook, await signed(subEvent("subscription.active")), makeEnv())
    expect(r.status).toBe(500)
    expect(rpcs("billing_record_event")).toEqual([])
  })
  it("a redelivered webhook is applied again harmlessly (the database keeps the newest state)", async () => {
    const env = makeEnv()
    await run(webhook, await signed(subEvent("subscription.active")), env)
    await run(webhook, await signed(subEvent("subscription.active")), env)
    expect(rpcs("billing_apply_subscription")).toHaveLength(2)
    expect(rpcs("billing_apply_subscription")[1].body).toEqual(rpcs("billing_apply_subscription")[0].body)
  })
})

describe("checkout, portal and plan", () => {
  it("starts a sandbox checkout tied to the user; the browser can't choose seats", async () => {
    const r = await run(checkout, post("/api/billing/checkout", { product: "cohort", cohortName: "  Lanzadera W27 ", seats: 500 }), makeEnv(), U1)
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ url: "https://sandbox.polar.sh/checkout/abc" })
    const c = calls.find(c => c.url.endsWith("/checkouts/"))!
    expect(c.url).toBe("https://sandbox-api.polar.sh/v1/checkouts/")
    expect(c.headers.get("Authorization")).toBe("Bearer polar_oat_test")
    expect(c.body).toEqual({
      products: ["prod_cohort"], external_customer_id: U1, success_url: "https://raisemaths.example/?checkout=done#tool",
      metadata: { user_id: U1, product: "cohort", cohort_name: "Lanzadera W27", seats: "20" },
    })
  })
  it("refuses unknown plans, signed-out users, a second subscription, and a site without payments set up", async () => {
    expect((await run(checkout, post("/api/billing/checkout", { product: "free_forever" }), makeEnv(), U1)).status).toBe(400)
    expect((await run(checkout, post("/api/billing/checkout", { product: "pro_month" }), makeEnv())).status).toBe(401)
    plans.set(U1, "pro")
    expect((await run(checkout, post("/api/billing/checkout", { product: "pro_year" }), makeEnv(), U1)).status).toBe(409)
    expect((await run(checkout, post("/api/billing/checkout", { product: "pro_month" }), makeEnv({ POLAR_PRODUCT_PRO_MONTH: undefined }), U2)).status).toBe(503)
    expect(calls.filter(c => c.url.includes("polar"))).toEqual([])
  })
  it("uses the live API only when POLAR_SERVER is exactly production", () => {
    expect(polarApi({})).toBe("https://sandbox-api.polar.sh/v1")
    expect(polarApi({ POLAR_SERVER: "Production" })).toBe("https://sandbox-api.polar.sh/v1")
    expect(polarApi({ POLAR_SERVER: "production" })).toBe("https://api.polar.sh/v1")
  })
  it("opens the customer portal, or says there's nothing to manage", async () => {
    const r = await run(portal, post("/api/billing/portal", {}), makeEnv(), U1)
    expect(await r.json()).toEqual({ url: "https://sandbox.polar.sh/portal/xyz" })
    expect(calls.find(c => c.url.endsWith("/customer-sessions/"))!.body).toEqual({ external_customer_id: U1, return_url: "https://raisemaths.example/#tool" })
    polar.portal = new Response("{}", { status: 404 })
    expect((await run(portal, post("/api/billing/portal", {}), makeEnv(), U1)).status).toBe(404)
  })
  it("reports the plan and its features, and fails closed when it can't be read", async () => {
    plans.set(U1, "cohort")
    const j = await (await run(me, get("/api/billing/me"), makeEnv(), U1)).json() as Record<string, any>
    expect(j).toMatchObject({ plan: "pro", source: "cohort", cohortName: "Lanzadera", features: { benchmarks: true, exports: true }, owned: [] })
    const buyer = await (await run(me, get("/api/billing/me"), makeEnv(), U2)).json() as Record<string, any>
    expect(buyer.owned).toEqual([{ name: "Lanzadera W27", joinCode: "ABCDE12345", seats: 20, used: 3, expiresAt: "2027-05-15T12:00:00Z" }])
    rpcFails.add("billing_plan")
    expect((await run(me, get("/api/billing/me"), makeEnv(), U1)).status).toBe(503)
  })
})

describe("cohort codes", () => {
  it("checks the code's shape before asking the database, and explains each answer", async () => {
    expect((await run(redeem, post("/api/billing/redeem", { code: "abc" }), makeEnv(), U1)).status).toBe(400)
    expect(rpcs()).toEqual([])
    for (const [res, status] of [["joined", 200], ["already_member", 200], ["not_found", 404], ["expired", 410], ["full", 409]] as const) {
      joinResult = res
      expect((await run(redeem, post("/api/billing/redeem", { code: "abcde12345" }), makeEnv(), U1)).status).toBe(status)
    }
    expect(rpcs("billing_join_cohort")[0].body).toEqual({ p_user: U1, p_code: "ABCDE12345" })
  })
  it("caps attempts per user, so codes can't be guessed", async () => {
    const env = makeEnv()
    joinResult = "not_found"
    for (let i = 0; i < 20; i++) expect((await run(redeem, post("/api/billing/redeem", { code: "ABCDE12345" }), env, U1)).status).toBe(404)
    expect((await run(redeem, post("/api/billing/redeem", { code: "ABCDE12345" }), env, U1)).status).toBe(429)
  })
})

describe("paid gates on the server", () => {
  const blckout = PRESETS.blckout
  const exportBody = (kind: string) => ({ kind, inputs: blckout.inputs, region: blckout.region, ccy: blckout.ccy })

  it("benchmarks: 401 signed out, 402 on Free, the data on Pro, 503 if the plan can't be read", async () => {
    expect((await run(spain, get("/api/benchmarks"), makeEnv())).status).toBe(401)
    const free = await run(spain, get("/api/benchmarks"), makeEnv(), U1)
    expect(free.status).toBe(402)
    expect(JSON.stringify(await free.json())).not.toMatch(/ebitda/)
    plans.set(U1, "pro")
    const pro = await run(spain, get("/api/benchmarks"), makeEnv(), U1)
    expect(pro.status).toBe(200)
    expect(pro.headers.get("Cache-Control")).toBe("private, max-age=600")
    expect(Object.keys(((await pro.json()) as any).spain)).toEqual(["all", "software", "itservices", "platforms", "biotech", "engineering"])
    rpcFails.add("billing_plan")
    expect((await run(spain, get("/api/benchmarks"), makeEnv(), U1)).status).toBe(503)
  })
  it("exports: 402 on Free for both files", async () => {
    expect((await run(exportsCreate, post("/api/exports", exportBody("workbook")), makeEnv(), U1)).status).toBe(402)
    expect((await run(exportsCreate, post("/api/exports", exportBody("onepager")), makeEnv(), U1)).status).toBe(402)
  })
  it("exports on Pro: the server builds exactly the workbook the engine would", async () => {
    plans.set(U1, "pro")
    const r = await run(exportsCreate, post("/api/exports", exportBody("workbook")), makeEnv(), U1)
    expect(r.status).toBe(200)
    const j = await r.json() as any
    expect(j.sheets).toEqual(JSON.parse(JSON.stringify(cashFlowWorkbook(buildModel(blckout.inputs, blckout.region, blckout.ccy)))))
    expect(j.company).toBe(blckout.inputs.name)
  })
  it("exports on Pro: the one-pager comes back as page HTML, a file and plain text, with the founder's text escaped", async () => {
    plans.set(U1, "pro")
    const body = { ...exportBody("onepager"), inputs: { ...blckout.inputs, name: "<script>x</script>" }, extra: { headline: "Hi", sources: { typed: 1, sourced: 2, est: 3 }, cites: [{ label: "ok", url: "https://a.example" }, { label: "bad", url: "javascript:alert(1)" }] } }
    const j = await (await run(exportsCreate, post("/api/exports", body), makeEnv(), U1)).json() as any
    expect(j.file).toMatch(/^<!doctype html>/i)
    expect(j.body).not.toMatch(/<script>x/)
    expect(j.body).not.toMatch(/javascript:/)
    expect(typeof j.text).toBe("string")
  })
  it("exports: refuses junk before checking the plan", async () => {
    plans.set(U1, "pro")
    for (const b of [null, [], { kind: "pdf", inputs: {} }, { kind: "workbook" }]) {
      expect((await run(exportsCreate, post("/api/exports", b), makeEnv(), U1)).status).toBe(400)
    }
  })
  it("exports: absurd numbers are clamped, not crashed on", async () => {
    plans.set(U1, "pro")
    const inputs = { ...blckout.inputs, raise: 1e308, growth: 1e9, window: -5, items: Array.from({ length: 500 }, () => ({ monthly: 1e300, from: -1, to: 1e6, cat: "nope" })) }
    const r = await run(exportsCreate, post("/api/exports", { kind: "workbook", inputs, region: "xx", ccy: "BTC" }), makeEnv(), U1)
    expect(r.status).toBe(200)
  })
})
