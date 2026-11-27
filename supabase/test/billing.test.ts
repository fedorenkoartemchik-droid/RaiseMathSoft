// Runs supabase/migrations 001–003 on an in-memory Postgres (PGlite) and checks the billing rules: who counts as paid,
// that late webhooks can't undo newer ones, cohort seats, and that the browser can read its own plan but never write it.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { PGlite } from "@electric-sql/pglite"
import { beforeAll, describe, expect, it } from "vitest"

const MIGRATIONS = join(__dirname, "..", "migrations")
const sql = (f: string) => readFileSync(join(MIGRATIONS, f), "utf8")
const A = "00000000-0000-0000-0000-00000000000a"
const B = "00000000-0000-0000-0000-00000000000b"
const C = "00000000-0000-0000-0000-00000000000c"
const D = "00000000-0000-0000-0000-00000000000d"

let db: PGlite
async function as(role: "authenticated" | "anon" | "service_role", uid: string | null, query: string, params: unknown[] = []) {
  await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`)
  try { return await db.query<Record<string, unknown>>(query, params) } finally { await db.exec("reset role") }
}
const svc = (query: string, params: unknown[] = []) => as("service_role", null, query, params)
async function fails(p: Promise<unknown>): Promise<string> {
  try { await p } catch (e) { return (e as Error).message }
  throw new Error("expected the database to refuse this")
}
const plan = async (u: string) => (await svc("select * from public.billing_plan($1)", [u])).rows[0]
const days = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString()
const applySub = (u: string, sub: string, status: string, periodEnd: string | null, modified: string, cancel = false) =>
  svc("select public.billing_apply_subscription($1, $2, 'cus_1', $3, 'month', $4, $5, $6)", [u, sub, status, periodEnd, cancel, modified])

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role; grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `)
  await db.exec(sql("001_projects.sql"))
  await db.exec(sql("002_projects_limits.sql"))
  await db.exec(sql("003_billing.sql"))
  await db.exec(sql("003_billing.sql"))   // safe to run twice
  // Supabase's default grants on new tables
  await db.exec(`grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;`)
  await db.exec(sql("003_billing.sql"))   // the migration's revokes win over the defaults
  await db.exec(`insert into auth.users values ('${A}'), ('${B}'), ('${C}'), ('${D}')`)
}, 30_000)

describe("billing (supabase/migrations/003_billing.sql)", () => {
  it("everyone starts on the free plan", async () => {
    expect(await plan(A)).toMatchObject({ plan: "free", source: null })
  })

  it("an active subscription is pro; a late, older webhook can't undo a newer one", async () => {
    await applySub(A, "sub_1", "active", days(30), "2026-11-10T10:00:00Z")
    expect(await plan(A)).toMatchObject({ plan: "pro", source: "subscription" })
    await applySub(A, "sub_1", "incomplete", null, "2026-11-10T09:00:00Z")   // arrives late
    expect(await plan(A)).toMatchObject({ plan: "pro" })
    await applySub(A, "sub_1", "active", days(30), "2026-11-11T10:00:00Z", true)
    expect(await plan(A)).toMatchObject({ plan: "pro", cancel_at_period_end: true })
    await applySub(A, "sub_1", "canceled", days(30), "2026-11-12T10:00:00Z")
    expect(await plan(A)).toMatchObject({ plan: "free" })
  })

  it("a lapsed period counts for 3 days of grace, then stops", async () => {
    await applySub(B, "sub_2", "past_due", days(-2), "2026-11-10T10:00:00Z")
    expect((await plan(B)).plan).toBe("pro")
    await applySub(B, "sub_2", "past_due", days(-4), "2026-11-11T10:00:00Z")
    expect((await plan(B)).plan).toBe("free")
  })

  it("a cohort order makes one cohort with one code, however many times the webhook arrives", async () => {
    const code1 = (await svc("select public.billing_create_cohort($1, 'ord_1', 'Lanzadera W27', 2, $2) as c", [C, days(180)])).rows[0].c as string
    const code2 = (await svc("select public.billing_create_cohort($1, 'ord_1', 'Lanzadera W27', 2, $2) as c", [C, days(180)])).rows[0].c as string
    expect(code1).toMatch(/^[A-F0-9]{10}$/)
    expect(code2).toBe(code1)
    expect((await svc("select count(*)::int as n from public.cohorts")).rows[0].n).toBe(1)
  })

  it("founders join with the code until the seats run out; a refund ends the seats", async () => {
    const code = (await svc("select join_code from public.cohorts where polar_order_id = 'ord_1'")).rows[0].join_code as string
    const join = async (u: string, c = code) => (await svc("select public.billing_join_cohort($1, $2) as r", [u, c])).rows[0].r
    expect(await join(D, "nope")).toBe("not_found")
    expect(await join(D, code.toLowerCase())).toBe("joined")
    expect(await join(D)).toBe("already_member")
    expect(await plan(D)).toMatchObject({ plan: "pro", source: "cohort", cohort_name: "Lanzadera W27" })
    expect(await join(B)).toBe("joined")
    expect(await join(A)).toBe("full")
    await svc("select public.billing_end_cohort('ord_1')")
    expect((await plan(D)).plan).toBe("free")
    expect(await join(A)).toBe("expired")
  })

  it("the buyer sees their cohort's code and seats taken", async () => {
    const { rows } = await svc("select * from public.billing_owned_cohorts($1)", [C])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ name: "Lanzadera W27", seats: 2, used: 2 })
    expect((await svc("select * from public.billing_owned_cohorts($1)", [D])).rows).toEqual([])
  })
  it("a webhook is stored once", async () => {
    const rec = async () => (await svc("select public.billing_record_event('msg_1', 'order.paid', $1, 'pro_month', 'cus_1', 'sub_1', 'ord_9', 'paid', 1900, 'eur', now()) as ok", [A])).rows[0].ok
    expect(await rec()).toBe(true)
    expect(await rec()).toBe(false)
  })

  it("the browser reads its own plan rows and nothing else", async () => {
    expect((await as("authenticated", A, "select user_id from public.entitlements")).rows).toEqual([{ user_id: A }])
    expect((await as("authenticated", D, "select user_id from public.entitlements")).rows).toEqual([])
    expect((await as("authenticated", D, "select user_id from public.cohort_members")).rows).toEqual([{ user_id: D }])
    expect((await as("authenticated", C, "select name from public.cohorts")).rows).toEqual([{ name: "Lanzadera W27" }])
    expect((await as("authenticated", A, "select * from public.billing_events")).rows).toEqual([])
  })

  it("the browser can't make itself pro: no writes, no billing functions", async () => {
    expect(await fails(as("authenticated", D, `insert into public.entitlements (user_id, status) values ('${D}', 'active')`))).toMatch(/permission denied/)
    expect(await fails(as("authenticated", A, "update public.entitlements set current_period_end = now() + interval '9 years'"))).toMatch(/permission denied/)
    expect(await fails(as("authenticated", D, `select public.billing_apply_subscription('${D}', 's', 'c', 'active', 'month', null, false, now())`))).toMatch(/permission denied/)
    expect(await fails(as("authenticated", D, `select public.billing_join_cohort('${D}', 'X')`))).toMatch(/permission denied/)
    expect(await fails(as("authenticated", D, `select * from public.billing_plan('${A}')`))).toMatch(/permission denied/)
    expect(await fails(as("authenticated", D, `select * from public.billing_owned_cohorts('${C}')`))).toMatch(/permission denied/)
    expect(await fails(as("anon", null, "select * from public.entitlements"))).toMatch(/permission denied/)
  })
})
