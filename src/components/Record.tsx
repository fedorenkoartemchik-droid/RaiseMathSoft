import { More } from "@/components/ui/more"
import { useRef, useState } from "react"
import { money, pct } from "@/lib/format"
import type { Inputs, Model } from "@/lib/model"
import { parseFile, extract, type ImportResult } from "@/lib/importer"
import { gaps, longDate, type Sources } from "@/lib/provenance"
import { simulate } from "@/lib/forecast"
import { useAI } from "@/lib/ai"
import { openSignIn } from "@/components/SignIn"

const LABELS: Partial<Record<keyof Inputs, string>> = {
  raise: "Raise", pre: "Pre-money", cash: "Cash now", mrr: "Monthly revenue", growth: "Growth /mo", margin: "Gross margin", costs: "Monthly costs",
  costGrowth: "Cost growth /mo", revStart: "Revenue starts", revStartMrr: "First paid month", target: "Milestone MRR", window: "Months to close", pool: "Option pool",
}
const PCT: (keyof Inputs)[] = ["growth", "margin", "costGrowth", "pool"]
const MONTHS: (keyof Inputs)[] = ["revStart", "window"]

/** Drop a deck, a spreadsheet or a screenshot; the numbers get read out, with the quote each one came from. */
export function Import({ sym, onUse }: { sym: string; onUse: (r: ImportResult, picked: (keyof Inputs)[]) => void }) {
  const sample = useAI()
  const images = true
  const [state, setState] = useState<"idle" | "reading" | "done" | "error">("idle")
  const [msg, setMsg] = useState("")
  const [res, setRes] = useState<ImportResult | null>(null)
  const [picked, setPicked] = useState<Set<keyof Inputs>>(new Set())
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)


  async function read(file: File) {
    if (!sample) return
    setState("reading"); setRes(null); setMsg(`Reading ${file.name}…`)
    try {
      const parsed = await parseFile(file, images)
      setMsg(parsed.images ? `Sending ${parsed.images.length} page${parsed.images.length > 1 ? "s" : ""} to Claude…` : "Pulling out the numbers…")
      const r = await extract(sample, file, parsed)
      setRes(r); setPicked(new Set(r.found.filter(f => f.confidence !== "low").map(f => f.key))); setState("done")
      setMsg(r.found.length ? "" : "No usable numbers found. Try the financial slides, or a spreadsheet.")
    } catch (e: any) {
      setState("error")
      setMsg(e?.code === "not_granted" ? "Sign in to read a deck." : e?.code === "rate_limited" ? e.message : e?.message || "Couldn't read that file.")
    }
  }

  const fmt = (k: keyof Inputs, v: number) => PCT.includes(k) ? pct(v / 100, 1) : MONTHS.includes(k) ? `${v} mo` : money(v, sym)

  return (
    <div className="rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold tracking-[-0.02em]">Start from your deck</h3>
        <span className="text-xs text-muted-foreground">PDF · XLSX · CSV{images ? " · screenshot" : ""}</span>
      </div>
      {!sample ? (
        <p className="mt-2 text-sm text-muted-foreground">Reading a deck uses AI, so it needs a free account. <button type="button" onClick={openSignIn} className="font-semibold text-brand-blue">Sign in with your email</button>, or type the numbers below.</p>
      ) : (
        <>
          <div
            onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) read(f) }}
            className={`mt-3 grid place-items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${over ? "border-brand-blue bg-sky" : "border-line bg-soft"}`}>
            <p className="text-sm">Drop your deck or model here. Each number comes back with the line it came from.</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button type="button" disabled={!sample || state === "reading"} onClick={() => input.current?.click()} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-ink-fg disabled:opacity-50">Choose a file</button>
              <span className="text-xs text-muted-foreground">Nothing is stored. The file is read once.</span>
            </div>
            <input ref={input} type="file" accept={`.pdf,.xlsx,.xls,.csv,.txt${images ? ",image/*" : ""}`} className="sr-only" aria-label="Upload a pitch deck, spreadsheet or screenshot" onChange={e => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = "" }} />
          </div>
          {msg && <p className={`mt-3 text-sm ${state === "error" ? "text-bad" : "text-muted-foreground"}`}>{state === "reading" && <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-brand-blue align-middle" />}{msg}</p>}
          {res && res.found.length > 0 && (
            <div className="mt-4 grid gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm"><b>{res.found.length} number{res.found.length > 1 ? "s" : ""}</b> in {res.file}{res.company ? ` for ${res.company}` : ""}{res.currency ? ` (${res.currency})` : ""}. Untick anything that looks wrong.</p>
              </div>
              <ul className="grid gap-1.5">
                {res.found.map(f => (
                  <li key={f.key} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl bg-soft px-3 py-2 text-[13px]">
                    <input type="checkbox" id={`imp-${f.key}`} checked={picked.has(f.key)} onChange={e => setPicked(p => { const n = new Set(p); e.target.checked ? n.add(f.key) : n.delete(f.key); return n })} className="mt-1 accent-[hsl(229_87%_54%)]" />
                    <label htmlFor={`imp-${f.key}`} className="min-w-0 cursor-pointer">
                      <span className="font-semibold">{LABELS[f.key] ?? f.key}</span>
                      <span className={`ml-2 rounded-md px-1.5 py-0.5 font-mono text-[10px] uppercase ${f.confidence === "high" ? "bg-ok-soft text-ok" : f.confidence === "medium" ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad"}`}>{f.confidence}</span>
                      <span className="block truncate text-muted-foreground" title={f.quote}>{f.where ? `${f.where} · ` : ""}“{f.quote}”</span>
                    </label>
                    <span className="font-mono font-medium">{fmt(f.key, f.value)}</span>
                  </li>
                ))}
              </ul>
              {res.notes && <p className="text-xs text-muted-foreground">{res.notes}</p>}
              <button type="button" disabled={picked.size === 0} onClick={() => onUse(res, [...picked])} className="justify-self-start rounded-full bg-brand-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Use {picked.size} number{picked.size === 1 ? "" : "s"}</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/** The questions an investor will ask that the record can't answer yet. */
export function Gaps({ x, src, focus }: { x: Inputs; src: Sources; focus: (id: string) => void }) {
  const g = gaps(x, src)
  if (!g.length) return (
    <div className="rounded-[18px] bg-ok-soft px-5 py-4 text-sm text-ok"><b>Record complete.</b> Every number investors ask for first has a source.</div>
  )
  return (
    <div className="grid gap-2 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2"><h3 className="text-lg font-semibold tracking-[-0.02em]">What's missing</h3><span className="text-xs text-muted-foreground">{g.length} open</span></div>
      <ul className="grid gap-1.5">
        {g.map(it => (
          <li key={it.id + it.text} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-soft px-3 py-2 text-[13px]">
            <span><b>{it.text.split(". ")[0]}.</b> {it.text.split(". ").slice(1).join(". ")}</span>
            <button type="button" onClick={() => focus(it.field)} className="rounded-full bg-card px-3 py-1 text-xs font-semibold text-brand-blue">Add it</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Burn, runway and round size as one line: the format fundraising platforms ask founders to type from memory. Here it's computed. */
export function OneLine({ m }: { m: Model }) {
  const [copied, setCopied] = useState<"" | "ok" | "fail">("")
  const gross = money(m.costs, m.sym)
  const noRev = simulate({ ...m.plan, mrr: 0, revStartMrr: 0 })
  const runwayNoRev = isFinite(noRev.cashOut) ? noRev.cashOut - 1 : Infinity
  const line = `${m.raise > 0 ? `Round size: ${money(m.raise, m.sym)}.` : "Round size: not raising."} Burn: ${gross} per month (gross, before revenue). Runway: ${m.alive ? "does not run out; break-even in month " + m.base.breakeven : `${m.runway} months with revenue, ${isFinite(runwayNoRev) ? runwayNoRev : "∞"} without`}, as of ${longDate()}.`
  const copy = async () => {
    try { await navigator.clipboard.writeText(line); setCopied("ok") }
    catch { setCopied("fail"); const r = document.createRange(); const el = document.getElementById("oneline"); if (el) { r.selectNodeContents(el); const s = window.getSelection(); s?.removeAllRanges(); s?.addRange(r) } }
    setTimeout(() => setCopied(""), 2000)
  }
  return (
    <div className="grid gap-2 rounded-[18px] bg-ink p-5 text-ink-fg sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-fg/70">Your numbers, one line</div>
        <button type="button" onClick={copy} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25">{copied === "ok" ? "Copied" : copied === "fail" ? "Selected, press copy" : "Copy"}</button>
      </div>
      <p id="oneline" className="font-mono text-[13px] leading-relaxed">{line}</p>
      <More label="Why this line" tone="ink">Fundraising platforms ask you to type this from memory. Here it comes out of the month-by-month forecast, and it changes when your inputs do.</More>
    </div>
  )
}
