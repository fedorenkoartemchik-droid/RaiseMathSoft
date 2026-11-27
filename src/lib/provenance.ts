// Where each number came from. Shown next to every field, the way a good startup record does it.
import type { Inputs } from "@/lib/model"

export type SrcKind = "you" | "deck" | "est" | "example" | "advisor" | "source" | "derived"
export type Src = { kind: SrcKind; at: string; note?: string }
export type Sources = Partial<Record<keyof Inputs, Src>>

export const today = () => new Date().toISOString().slice(0, 10)
export const fmtDate = (iso: string) => {
  const d = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""))
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}
export const longDate = (d = new Date()) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })

export const SRC_LABEL: Record<SrcKind, string> = { you: "You", deck: "Deck", est: "Est.", example: "Example", advisor: "Bob", source: "Source", derived: "Derived" }
export const SRC_TONE: Record<SrcKind, string> = {
  you: "bg-ok-soft text-ok", deck: "bg-sky text-brand-blue", est: "bg-warn-soft text-warn", example: "bg-soft text-muted-foreground", advisor: "bg-[hsl(247_79%_95%)] text-[hsl(247_50%_40%)]", source: "bg-sky text-brand-blue", derived: "bg-[hsl(247_79%_95%)] text-[hsl(247_50%_40%)]",
}

/** Short chip text: "You · 7 Nov", "Deck · p.4", "Est.", "Example". */
export function srcText(s?: Src) {
  if (!s) return "Example"
  if (s.kind === "est" || s.kind === "example") return SRC_LABEL[s.kind]
  if (s.kind === "source") return "Source"
  if (s.kind === "derived") return "Derived"
  const when = fmtDate(s.at).replace(/ \d{4}$/, "")
  return s.note ? `${SRC_LABEL[s.kind]} · ${s.note}` : `${SRC_LABEL[s.kind]} · ${when}`
}

/** Sources for a preset: the fields that were guesses are estimates, the rest are example data. */
export function presetSources(guesses: (keyof Inputs)[]): Sources {
  const out: Sources = {}
  const all: (keyof Inputs)[] = ["raise", "pre", "cash", "mrr", "growth", "margin", "costs", "costGrowth", "revStart", "revStartMrr", "target", "window", "pool", "buffer", "iamt", "idisc", "icap", "s1", "s2"]
  for (const k of all) out[k] = { kind: guesses.includes(k) ? "est" : "example", at: today() }
  return out
}

/** What an investor will ask that the record can't answer yet. */
export function gaps(x: Inputs, src: Sources): { id: string; field: keyof Inputs; text: string }[] {
  const g: { id: string; field: keyof Inputs; text: string }[] = []
  if (x.pre <= 0) g.push({ id: "pre", field: "pre", text: "Investors will ask what the company is worth. No valuation yet." })
  if (x.target <= 0) g.push({ id: "target", field: "target", text: "Investors will ask what this round gets you to. No milestone yet." })
  if (x.mrr <= 0 && x.revStart <= 0) g.push({ id: "mrr", field: "mrr", text: "Investors will ask when revenue starts. Nothing on this yet." })
  if (x.revStart > 0 && x.revStartMrr <= 0) g.push({ id: "revStartMrr", field: "revStartMrr", text: "Investors will ask what the first paid month looks like. Nothing on this yet." })
  if (x.costs <= 0) g.push({ id: "costs", field: "costs", text: "Investors will ask what you spend each month. Nothing on this yet." })
  else if (src.costs?.kind === "est") g.push({ id: "costs", field: "costs", text: "Investors will ask your real monthly costs. Still an estimate." })
  if (src.growth?.kind === "est" && x.mrr > 0) g.push({ id: "growth", field: "growth", text: "Investors will ask your actual month-on-month growth. Still an estimate." })
  if (x.cash <= 0 && src.cash?.kind !== "you") g.push({ id: "cash", field: "cash", text: "Investors will ask how much cash you have today. Nothing on this yet." })
  return g
}
