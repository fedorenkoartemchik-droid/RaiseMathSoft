// Finds the real-company cases closest to a founder's startup. Used by Bob's quick answers and his tools.
import { CASES, type Case } from "@/lib/cases"

// industry picker id → case categories that count as "similar"
const NEAR: Record<string, string[]> = {
  consumer: ["consumer"], ecommerce: ["e-commerce", "marketplace", "consumer"], edtech: ["edtech", "meditation/learning"],
  gaming: ["gaming", "social"], saas: ["saas"], fintech: ["fintech"], ai: ["ai apps"],
  healthtech: ["healthtech", "health & wellness"], biotech: ["healthtech"], medical_devices: ["healthtech", "hardware"],
  hardware: ["hardware"], energy: ["climate"], all: [],
}

function score(c: Case, words: string[], cats: string[]) {
  const hay = `${c.company} ${c.category} ${c.models.join(" ")} ${c.pricing} ${c.lesson}`.toLowerCase()
  let s = words.reduce((a, w) => a + (w.length > 2 && hay.includes(w) ? 1 : 0), 0)
  if (cats.some(k => c.category.toLowerCase().includes(k))) s += 3
  return s
}
export function findCases(query: string, industry: string, n = 6) {
  const words = query.toLowerCase().split(/[^a-z0-9+]+/)
  const cats = NEAR[industry] ?? []
  return [...CASES].map(c => ({ c, s: score(c, words, cats) })).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.c)
}
