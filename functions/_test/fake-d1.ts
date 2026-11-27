// Test double for a D1 binding: an in-memory SQLite database (Node's built-in node:sqlite) with the real migrations
// applied, so tests run the exact SQL production runs. Implements the parts of the D1 API the services use.
import { DatabaseSync } from "node:sqlite"
import { readFileSync, readdirSync } from "node:fs"

const MIGRATIONS = new URL("../../d1/migrations/", import.meta.url).pathname

class Statement {
  constructor(private db: DatabaseSync, private sql: string, private args: unknown[] = []) {}
  bind(...args: unknown[]) { return new Statement(this.db, this.sql, args) }
  rows() { return this.db.prepare(this.sql).all(...(this.args as never[])) as Record<string, unknown>[] }
  async all() { return { results: this.rows(), success: true, meta: {} } }
  async first() { return this.rows()[0] ?? null }
  async run() { this.rows(); return { results: [], success: true, meta: {} } }
}

export function fakeD1() {
  const db = new DatabaseSync(":memory:")
  for (const f of readdirSync(MIGRATIONS).filter(f => f.endsWith(".sql")).sort()) db.exec(readFileSync(MIGRATIONS + f, "utf8"))
  let down = false
  const guard = () => { if (down) throw new Error("D1_ERROR: database unavailable") }
  const d1 = {
    prepare: (sql: string) => { guard(); return new Statement(db, sql) },
    // like D1, a batch runs in one transaction and returns one result per statement
    batch: async (stmts: Statement[]) => {
      guard()
      db.exec("BEGIN")
      try { const out = stmts.map(s => ({ results: s.rows(), success: true, meta: {} })); db.exec("COMMIT"); return out }
      catch (e) { db.exec("ROLLBACK"); throw e }
    },
    exec: async (sql: string) => { guard(); db.exec(sql); return { count: 1, duration: 0 } },
  }
  return {
    d1: d1 as unknown as D1Database,
    rows: () => db.prepare("SELECT key, hits, expires_at FROM rate_limits ORDER BY key").all() as { key: string; hits: number; expires_at: number }[],
    setDown: (v: boolean) => { down = v },
    /** Any SELECT, for tables other than rate_limits. */
    query: (sql: string) => db.prepare(sql).all() as Record<string, unknown>[],
  }
}
