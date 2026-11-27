// Service: fixed-window rate limits, counted in D1 (SQLite). The /api middleware uses it for per-network limits and
// the controllers for per-user and global ones; the policies themselves live in functions/_lib/limits.ts.
//
// Counting is atomic: the upsert adds a hit only while the window is below its limit, so parallel requests can't
// overshoot it. A request is counted against all of its rules or none, so a refused request uses up nothing.
// Subjects (user ids, network addresses) are stored as SHA-256 hashes, and rows are deleted once their window ends.
import { hashed } from "../_lib/hash"

export type Window = "minute" | "hour" | "day"
export type Rule = { name: string; subject: string; max: number; per: Window }
export type Verdict =
  | { ok: true }
  | { ok: false; reason: "limited"; rule: Rule; retryAfter: number }   // retryAfter: seconds until the window resets
  | { ok: false; reason: "unavailable"; retryAfter: number }           // the counters couldn't be reached

export const WINDOW_SECONDS: Record<Window, number> = { minute: 60, hour: 3600, day: 86400 }
const UNAVAILABLE_RETRY = 30

/**
 * Counts one request against every rule. Windows are aligned to UTC, so a "day" resets at midnight UTC.
 * Fails closed: if D1 can't be reached the answer is "unavailable", never "allowed".
 */
export async function hit(db: D1Database, rules: Rule[], now = Date.now()): Promise<Verdict> {
  const t = Math.floor(now / 1000)
  const slots = await Promise.all(rules.map(async rule => {
    const len = WINDOW_SECONDS[rule.per], start = t - (t % len)
    return { rule, key: `${rule.name}:${await hashed(rule.subject)}:${start}`, expires: start + len }
  }))
  const refuse = (s: (typeof slots)[number]): Verdict => ({ ok: false, reason: "limited", rule: s.rule, retryAfter: Math.max(1, s.expires - t) })
  try {
    // 1. With several rules, check them all first, so a request one rule refuses isn't counted against the others.
    if (slots.length > 1) {
      const { results } = await db.prepare(`SELECT key, hits FROM rate_limits WHERE key IN (${slots.map(() => "?").join(",")})`)
        .bind(...slots.map(s => s.key)).all<{ key: string; hits: number }>()
      const hits = new Map(results.map(r => [r.key, r.hits]))
      const full = slots.find(s => (hits.get(s.key) ?? 0) >= s.rule.max)
      if (full) return refuse(full)
    }
    // 2. Count the hit. A window that is full (or filled up since step 1) updates nothing and returns no row.
    const upsert = db.prepare("INSERT INTO rate_limits (key, hits, expires_at) VALUES (?1, 1, ?2) ON CONFLICT (key) DO UPDATE SET hits = hits + 1 WHERE hits < ?3 RETURNING hits")
    const out = await db.batch([
      ...slots.map(s => upsert.bind(s.key, s.expires, s.rule.max)),
      db.prepare("DELETE FROM rate_limits WHERE expires_at <= ?1").bind(t),
    ])
    const full = slots.find((_, i) => !out[i]?.results?.length)
    return full ? refuse(full) : { ok: true }
  } catch {
    return { ok: false, reason: "unavailable", retryAfter: UNAVAILABLE_RETRY }
  }
}
