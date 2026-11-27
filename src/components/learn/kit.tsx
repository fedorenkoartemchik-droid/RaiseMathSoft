// The pieces every lesson is built from: numbered sources, parts, formulas, the founder's own working, money inputs,
// real-company cards and the choose-one quiz. One look across all lessons.
import { createContext, useContext, useState } from "react"
import type { LessonSource, QuizQ } from "@/lib/lessons"
import { currentLang, tr, useLang } from "@/lib/i18n"
import { SHOW_SOURCES } from "@/lib/display"

const SourcesCtx = createContext<LessonSource[]>([])
export const SourcesProvider = SourcesCtx.Provider

export function Ref({ id }: { id: string }) {
  if (!SHOW_SOURCES) return null
  const list = useContext(SourcesCtx)
  const n = list.findIndex(s => s.id === id) + 1
  return <a href={`#src-${n}`} onClick={e => { e.preventDefault(); document.getElementById(`src-${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" }) }}
    className="ml-0.5 align-super font-mono text-[10px] font-semibold text-brand-blue no-underline hover:underline" aria-label={`${tr("Source", "Fuente")} ${n}`}>[{n}]</a>
}

/** A plain number with `d` decimals at most, trailing zeros dropped; Spanish uses a decimal comma. */
export const fx = (x: number, d = 1) => { const s = String(+x.toFixed(d)); return currentLang() === "es" ? s.replace(".", ",") : s }
/** Percent: "7.24%" in English, "7,24 %" in Spanish (RAE: space before %). Keeps `d` decimals. */
export const pct = (x: number, d = 1) => {
  if (!isFinite(x)) return "—"
  const s = (x * 100).toFixed(d)
  return currentLang() === "es" ? `${s.replace(".", ",")} %` : `${s}%`
}
/** Compact money: "€60k", "€1.5M" in English; "60 k€", "1,5 M€" in Spanish, where the symbol follows the number. */
export function eur(x: number, sym = "€") {
  if (!isFinite(x)) return "—"
  const a = Math.abs(x), sign = x < 0 ? "−" : ""
  const [v, unit] = a >= 1e9 ? [+(a / 1e9).toFixed(2), tr("B", " mil M")] : a >= 1e6 ? [+(a / 1e6).toFixed(2), "M"] : a >= 1e3 ? [+(a / 1e3).toFixed(a >= 1e5 ? 0 : 1), "k"] : [Math.round(a), ""]
  if (currentLang() === "es") return `${sign}${String(v).replace(".", ",")}${unit ? (unit.startsWith(" ") ? unit : " " + unit) : ""}${unit ? "" : " "}${sym}`
  return `${sign}${sym}${v}${unit}`
}
export const mo = (x: number, d = 1) => (isFinite(x) ? tr(`${fx(x, d)} months`, `${fx(x, d)} meses`) : tr("never runs out", "nunca se acaba"))
/** Reads what the founder typed. One separator followed by exactly three digits is a thousands mark ("60,000",
 *  "60.000"); any other single separator is the decimal ("1.5", "1,5"); with both, the last one is the decimal. */
export function num(v: string) {
  let s = v.replace(/[^0-9.,\-]/g, "")
  const lc = s.lastIndexOf(","), ld = s.lastIndexOf(".")
  if (lc >= 0 && ld >= 0) { const dec = lc > ld ? "," : "."; s = s.split(dec === "," ? "." : ",").join("").replace(dec, ".") }
  else if (lc >= 0 || ld >= 0) {
    const sep = lc >= 0 ? "," : ".", parts = s.split(sep)
    s = parts.length > 2 || /^\d{3}$/.test(parts[1]) ? parts.join("") : parts.join(".")
  }
  const n = parseFloat(s)
  return isFinite(n) ? n : null
}

export function Part({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line pt-8" aria-labelledby={`part-${n}`}>
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[12px] text-muted-foreground">{String(n).padStart(2, "0")}</span>
        <h2 id={`part-${n}`} className="text-[24px] font-semibold tracking-[-0.025em]">{title}</h2>
      </div>
      {children}
    </section>
  )
}

export function P({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return <p className={`max-w-[62ch] leading-relaxed ${muted ? "text-[15px] text-muted-foreground" : "text-[16px]"}`}>{children}</p>
}

export function Formula({ eq, parts }: { eq: string; parts: [string, string][] }) {
  return (
    <div className="grid gap-3 rounded-[20px] bg-soft p-5">
      <code className="font-mono text-[17px] font-semibold text-foreground">{eq}</code>
      <dl className="grid gap-1.5 text-[15px]">
        {parts.map(([k, v]) => <div key={k} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-3"><dt className="font-semibold">{k}</dt><dd className="text-muted-foreground">{v}</dd></div>)}
      </dl>
    </div>
  )
}

/** The founder's own working, line by line. */
export function Working({ lines, title, children }: { lines: React.ReactNode[]; title?: string; children?: React.ReactNode }) {
  const { t } = useLang()
  title ??= t("With your numbers", "Con tus números")
  return (
    <div className="grid gap-3 rounded-[20px] bg-sky/50 p-5">
      <b className="text-[15px]">{title}</b>
      <ol className="grid gap-1.5 font-mono text-[14px]">{lines.map((l, i) => <li key={i}>{i + 1}. {l}</li>)}</ol>
      {children}
    </div>
  )
}

export function Verdict({ tone, title, children }: { tone: "ok" | "warn" | "bad"; title: string; children: React.ReactNode }) {
  const bg = tone === "ok" ? "bg-ok-soft" : tone === "warn" ? "bg-warn-soft" : "bg-bad-soft"
  const ink = tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : "text-bad"
  return (
    <div className={`grid gap-1 rounded-[20px] p-5 ${bg}`} role="status">
      <b className={`text-[17px] ${ink}`}>{title}</b>
      <p className="text-[15px] leading-relaxed">{children}</p>
    </div>
  )
}

export const Waiting = ({ what }: { what?: string }) =>
  <p className="rounded-[20px] border border-dashed border-line p-5 text-[15px] text-muted-foreground">{what ?? tr("Fill in your numbers above and this part works itself out.", "Rellena tus números arriba y esta parte se calcula sola.")}</p>

/** A number input. `unit` sits before the value (€) or after it (%, months). */
export function Field({ label, hint, value, set, placeholder, unit = "€", after: after0 }: { label: string; hint?: string; value: string; set: (v: string) => void; placeholder?: string; unit?: string; after?: boolean }) {
  const after = after0 ?? (unit === "€" && currentLang() === "es")  // Spanish writes 20.000 €
  return (
    <label className="grid content-start gap-1.5">
      <span className="text-[14px] font-semibold">{label}</span>
      <span className="flex items-center rounded-xl border border-line bg-card px-3 focus-within:border-brand-blue">
        {!after && unit && <span className="font-mono text-[15px] text-muted-foreground">{unit}</span>}
        <input type="text" inputMode="decimal" value={value} placeholder={placeholder ?? "0"} onChange={e => set(e.target.value)}
          className="w-full min-w-0 bg-transparent px-2 py-2.5 font-mono text-[16px] outline-none" />
        {after && unit && <span className="font-mono text-[15px] text-muted-foreground">{unit}</span>}
      </span>
      {hint && <span className="text-[13px] leading-snug text-muted-foreground">{hint}</span>}
    </label>
  )
}

export const Grid = ({ children, cols = 3 }: { children: React.ReactNode; cols?: 2 | 3 | 4 }) =>
  <div className={`grid gap-4 ${cols === 2 ? "sm:grid-cols-2" : cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}>{children}</div>

/** A real company: name with its source, one line of context, then its numbers worked line by line. */
export function CaseCard({ name, src, sub, lines, note }: { name: string; src: string | string[]; sub: string; lines: React.ReactNode[]; note?: React.ReactNode }) {
  return (
    <div className="grid content-start gap-3 rounded-[20px] bg-card p-5 lift">
      <div className="grid gap-0.5">
        <b className="text-[18px] tracking-[-0.02em]">{name}{(Array.isArray(src) ? src : [src]).map(s => <Ref key={s} id={s} />)}</b>
        <span className="text-[14px] text-muted-foreground">{sub}</span>
      </div>
      <ol className="grid gap-1 font-mono text-[13px]">{lines.map((l, i) => <li key={i}>{l}</li>)}</ol>
      {note && <p className="text-[14px] leading-relaxed text-muted-foreground">{note}</p>}
    </div>
  )
}

/** Simple horizontal bars, values as fractions of `max`. */
export function Bars({ rows, max, fmt }: { rows: { label: string; v: number; tone?: string }[]; max: number; fmt: (v: number) => string }) {
  return (
    <div className="grid gap-2">
      {rows.map(r => (
        <div key={r.label} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_4.5rem] sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_5rem] items-center gap-3 text-[14px]">
          <span className="truncate">{r.label}</span>
          <span className="h-3 rounded-full bg-line" aria-hidden="true"><span className={`block h-3 rounded-full ${r.tone ?? "bg-brand-blue"}`} style={{ width: `${Math.max(0, Math.min(100, (r.v / (max || 1)) * 100))}%` }} /></span>
          <span className="text-right font-mono">{fmt(r.v)}</span>
        </div>
      ))}
    </div>
  )
}

const LETTERS = "ABCD"
/** Most quizzes list the right answer first. Each question shows its options rotated by a fixed step so the right one
 *  lands on different letters, the same way every time. Returns the original option index for each display slot. */
const STEPS = [1, 3, 0, 2, 2, 1, 3, 0]
export const displayOrder = (qIndex: number, n: number) => Array.from({ length: n }, (_, d) => (d - STEPS[qIndex % STEPS.length] % n + n) % n)

/** One question in the choose-one format: pick a letter, press Check, then every option shows why. */
function Question({ n, q: q0, picked, checked, pick, check }: { n: number; q: QuizQ; picked: number | null; checked: boolean; pick: (i: number) => void; check: () => void }) {
  const { t } = useLang()
  // show the options in rotated order; `picked` and `answer` stay as indexes into the shown list
  const order = displayOrder(n - 1, q0.options.length)
  const q = { ...q0, options: order.map(i => q0.options[i]), answer: order.indexOf(q0.answer) }
  return (
    <fieldset className="grid gap-4 rounded-[20px] bg-card p-5 sm:p-6 lift">
      <legend className="sr-only">{t("Question", "Pregunta")} {n}</legend>
      <p className="text-[17px] font-semibold leading-snug tracking-[-0.01em]"><span className="mr-2 font-mono text-[13px] font-normal text-muted-foreground">{n}.</span>{q.q}</p>
      <p className="text-[15px] font-semibold">{t("Choose 1 answer:", "Elige 1 respuesta:")}</p>
      <ul className="grid">
        {q.options.map((o, i) => {
          const right = i === q.answer, mine = i === picked
          if (checked && (right || mine)) {
            return (
              <li key={i} className={`my-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-[16px] border-2 p-4 ${right ? "border-ok" : "border-bad"}`}>
                <span className={`flex h-8 items-center gap-1 self-start rounded-full px-3 text-[14px] font-bold text-white ${right ? "bg-ok" : "bg-bad"}`}>
                  <span aria-hidden="true">{right ? "✓" : "✕"}</span>{LETTERS[i]}
                </span>
                <span className={`self-center text-[16px] font-medium ${right ? "text-ok" : "text-bad"}`}>{o.text}</span>
                <span className="col-start-2 text-[15px] leading-relaxed text-muted-foreground">{o.why}</span>
              </li>
            )
          }
          return (
            <li key={i} className="border-t border-line first:border-t-0">
              <button type="button" disabled={checked} aria-pressed={mine} onClick={() => pick(i)}
                className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 rounded-[12px] px-2 py-3.5 text-left ${checked ? "cursor-default" : "rm-item"}`}>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-[13px] font-semibold ${mine ? "border-foreground ring-2 ring-brand-blue ring-offset-2" : "border-muted-foreground/70 text-muted-foreground"}`}>{LETTERS[i]}</span>
                <span className="text-[16px]">{o.text}</span>
                {checked && <span className="col-start-2 text-[14px] leading-relaxed text-muted-foreground">{o.why}</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {!checked && (
        <div className="flex justify-end border-t border-line pt-4">
          <button type="button" disabled={picked === null} onClick={check}
            className="rm-cta rounded-full bg-brand-blue px-6 py-2.5 text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">{t("Check", "Comprobar")}</button>
        </div>
      )}
    </fieldset>
  )
}

export function Quiz({ quiz }: { quiz: QuizQ[] }) {
  const { t } = useLang()
  const blank = () => quiz.map(() => null as number | null)
  const [picked, setPicked] = useState(blank)
  const [checked, setChecked] = useState<boolean[]>(quiz.map(() => false))
  const done = checked.filter(Boolean).length
  const right = quiz.filter((q, i) => checked[i] && picked[i] === displayOrder(i, q.options.length).indexOf(q.answer)).length
  // one question at a time, so the lesson page isn't a wall of answer cards
  const [at, setAt] = useState(0)
  const i = Math.min(at, quiz.length - 1), q = quiz[i]
  const isRight = (k: number) => picked[k] === displayOrder(k, quiz[k].options.length).indexOf(quiz[k].answer)
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-muted-foreground">{t(`Question ${i + 1} of ${quiz.length}`, `Pregunta ${i + 1} de ${quiz.length}`)}</span>
        <div className="flex gap-1.5">
          {quiz.map((_, k) => (
            <button key={k} type="button" onClick={() => setAt(k)} aria-label={t(`Go to question ${k + 1}`, `Ir a la pregunta ${k + 1}`)} aria-current={k === i ? "step" : undefined}
              className={`size-2.5 rounded-full ${k === i ? "ring-2 ring-brand-blue ring-offset-2" : ""} ${checked[k] ? (isRight(k) ? "bg-ok" : "bg-bad") : "bg-line"}`} />
          ))}
        </div>
      </div>
      <Question key={i} n={i + 1} q={q} picked={picked[i]} checked={checked[i]}
        pick={j => setPicked(a => a.map((x, k) => k === i ? j : x))}
        check={() => setChecked(a => a.map((x, k) => k === i ? true : x))} />
      <div className="flex justify-between gap-3">
        <button type="button" disabled={i === 0} onClick={() => setAt(i - 1)} className="rounded-full px-4 py-2 text-[14px] font-semibold text-brand-blue disabled:invisible">{t("← Back", "← Atrás")}</button>
        {i < quiz.length - 1 && <button type="button" onClick={() => setAt(i + 1)} className={`rounded-full px-5 py-2 text-[14px] font-semibold ${checked[i] ? "rm-cta bg-brand-blue text-white" : "text-brand-blue"}`}>{checked[i] ? t("Next question →", "Siguiente pregunta →") : t("Skip →", "Saltar →")}</button>}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-[20px] bg-navy px-5 py-4 text-white" role="status">
        <span className="min-w-0 flex-1 text-[15px]">{done < quiz.length ? t(`${done} of ${quiz.length} checked`, `${done} de ${quiz.length} comprobadas`)
          : t(`${right} of ${quiz.length} right${right === quiz.length ? ". Lesson done." : ". Reread the formula and try again."}`,
              `${right} de ${quiz.length} bien${right === quiz.length ? ". Lección terminada." : ". Repasa la fórmula y vuelve a intentarlo."}`)}</span>
        {done > 0 && <button type="button" onClick={() => { setPicked(blank()); setChecked(quiz.map(() => false)); setAt(0) }} className="rm-cta rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-navy">{t("Start over", "Empezar de nuevo")}</button>}
      </div>
    </div>
  )
}

export function Remember({ items }: { items: string[] }) {
  return <ul className="grid max-w-[62ch] gap-2 text-[16px] leading-relaxed">{items.map(t => <li key={t}>• {t}</li>)}</ul>
}

export function SourceList({ sources }: { sources: LessonSource[] }) {
  const { t } = useLang()
  if (!SHOW_SOURCES) return null
  return (
    <section className="grid gap-2 border-t border-line pt-8" aria-labelledby="sources">
      <h2 id="sources" className="text-[16px] font-semibold">{t("Sources", "Fuentes")}</h2>
      <ol className="grid gap-1.5 text-[13px] leading-snug">
        {sources.map((s, i) => (
          <li key={s.id} id={`src-${i + 1}`} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-1">
            <span className="font-mono text-muted-foreground">[{i + 1}]</span>
            <a href={s.url} target="_blank" rel="noreferrer" className="break-words text-brand-blue">{s.label}</a>
          </li>
        ))}
      </ol>
    </section>
  )
}
