// Runs supabase/migrations on an in-memory Postgres (PGlite), with a small stand-in for Supabase's auth schema and
// roles, and checks the saved-companies rules the way a signed-in browser would hit them.
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { PGlite } from "@electric-sql/pglite"
import { beforeAll, describe, expect, it } from "vitest"

const MIGRATIONS = join(__dirname, "..", "migrations")
const sql = (f: string) => readFileSync(join(MIGRATIONS, f), "utf8")
const A = "00000000-0000-0000-0000-00000000000a"
const B = "00000000-0000-0000-0000-00000000000b"

let db: PGlite
/** Runs a query as a signed-in user (role authenticated, auth.uid() = uid). */
async function as(uid: string, query: string, params: unknown[] = []) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`)
  try { return await db.query<Record<string, unknown>>(query, params) } finally { await db.exec("reset role") }
}
async function fails(p: Promise<unknown>): Promise<string> {
  try { await p } catch (e) { return (e as Error).message }
  throw new Error("expected the database to refuse this")
}
const insert = (uid: string, owner: string, name: string, data = "{}") =>
  as(uid, "insert into public.projects (user_id, name, data) values ($1, $2, $3::jsonb) returning id", [owner, name, data])

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon nologin; create role authenticated nologin;
    grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
  `)
  await db.exec(sql("001_projects.sql"))
  await db.exec("grant select, insert, update, delete on public.projects to anon, authenticated;")   // Supabase's defaults
  await db.exec(sql("002_projects_limits.sql"))
  await db.exec(sql("002_projects_limits.sql"))   // safe to run twice
  await db.exec(`insert into auth.users values ('${A}'), ('${B}')`)
}, 30_000)

describe("saved companies (supabase/migrations)", () => {
  it("a user saves and reads their own company; another user sees none of it", async () => {
    await insert(A, A, "BLCKOUT", '{"x":{"raise":250000}}')
    expect((await as(A, "select name from public.projects")).rows).toEqual([{ name: "BLCKOUT" }])
    expect((await as(B, "select * from public.projects")).rows).toEqual([])
  })
  it("nobody can save a row as someone else, or hand a row to someone else", async () => {
    expect(await fails(insert(B, A, "sneaky"))).toMatch(/row-level security/)
    await as(A, "update public.projects set user_id = $1", [B]).catch(() => {})
    expect((await as(A, "select count(*)::int as n from public.projects")).rows[0].n).toBe(1)
  })
  it("signed-out visitors can't read the table at all", async () => {
    await db.exec("set role anon")
    try { expect(await fails(db.query("select * from public.projects"))).toMatch(/permission denied/) } finally { await db.exec("reset role") }
  })
  it("refuses names over 80 characters and data over 256 KB", async () => {
    expect(await fails(insert(A, A, "n".repeat(81)))).toMatch(/projects_name_length/)
    const big = JSON.stringify({ blob: "x".repeat(262_144) })
    expect(await fails(insert(A, A, "big", big))).toMatch(/projects_data_size/)
  })
  it("sets updated_at from the database clock, whatever the browser sends", async () => {
    await as(A, "update public.projects set name = 'BLCKOUT 2', updated_at = '2001-01-01'")
    const { rows } = await as(A, "select updated_at from public.projects")
    expect(new Date(rows[0].updated_at as string).getFullYear()).toBeGreaterThan(2020)
  })
  it("stops at 50 saved companies per user, with the error text the app looks for", async () => {
    for (let i = 0; i < 49; i++) await insert(A, A, `company ${i}`)
    expect(await fails(insert(A, A, "one too many"))).toMatch(/limit_reached/)
    expect((await insert(B, B, "B's first")).rows).toHaveLength(1)   // other users are unaffected
  }, 30_000)
})
