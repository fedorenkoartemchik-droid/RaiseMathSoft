import { More } from "@/components/ui/more"
import { useEffect, useMemo, useState } from "react"
import { commitments, monthLabel, type Commitment as C } from "@/lib/commitments"
import type { Model } from "@/lib/model"

const CHIP = { blue: "bg-sky text-brand-blue", mint: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad" }

const KEY = "rm-commitments"

export function Commitments({ m }: { m: Model }) {
  const list = useMemo(() => commitments(m), [m])
  const [on, setOn] = useState<Record<string, boolean>>({})
  const [copied, setCopied] = useState<"" | "ok" | "fail">("")
  // a tick belongs to one company and one exact promise: change the numbers and the tick lapses
  const key = (c: C) => `${m.name}|${c.id}|${c.month}|${c.what}`
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v) setOn(JSON.parse(v)) } catch {} }, [])
  const toggle = (c: C) => setOn(p => { const k = key(c); const n = { ...p, [k]: !p[k] }; try { localStorage.setItem(KEY, JSON.stringify(n)) } catch {}; return n })
  const isOn = (c: C) => !!on[key(c)]
  const text = () => list.filter(isOn).map(c => `By ${monthLabel(c.month)} (month ${c.month}): ${c.what}. Otherwise: ${c.orElse}.`).join("\n")
  const copy = async () => {
    try { await navigator.clipboard.writeText(text()); setCopied("ok") }
    catch { setCopied("fail"); const el = document.getElementById("commit-text"); if (el) { const r = document.createRange(); r.selectNodeContents(el); const sel = window.getSelection(); sel?.removeAllRanges(); sel?.addRange(r) } }
    setTimeout(() => setCopied(""), 2000)
  }
  const n = list.filter(isOn).length
  if (!list.length) return null
  return (
    <details className="group mt-6 rounded-[18px] bg-card lift p-5 sm:p-6">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <div>
          <h3 className="text-lg font-semibold tracking-[-0.02em]">Commitments</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">{list.length} dated promises from the base case. Tick the ones you'll be held to.</p>
        </div>
        <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="mt-4 flex justify-end">
        <button type="button" onClick={copy} disabled={!n} className="rounded-full border border-input bg-card px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40">{copied === "ok" ? "Copied" : copied === "fail" ? "Selected, press copy" : n ? `Copy ${n} to share` : "Copy to share"}</button>
      </div>
      <ul className="mt-4 grid gap-2">
        {list.map(c => (
          <li key={c.id} className={`grid grid-cols-[auto_1fr] items-start gap-3 rounded-2xl p-3.5 transition-colors ${isOn(c) ? "bg-sky/70" : "bg-soft"}`}>
            <input type="checkbox" id={`c-${c.id}`} checked={isOn(c)} onChange={() => toggle(c)} aria-label={`Hold me to: ${c.what}`} className="mt-1.5 size-4 accent-[hsl(229_87%_54%)]" />
            <label htmlFor={`c-${c.id}`} className="grid cursor-pointer gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${CHIP[c.tone]}`}>By {monthLabel(c.month)}</span>
                <span className="text-xs text-muted-foreground">month {c.month}</span>
              </span>
              <span className="text-[15px] font-semibold leading-snug">{c.what}</span>
              <span className="text-[13px] text-muted-foreground"><b className="text-foreground">Otherwise:</b> {c.orElse}</span>
            </label>
          </li>
        ))}
      </ul>
      <More className="mt-3">Each promise has an "otherwise". Months count from today. Change the inputs and the dates move with them; a tick lapses when its promise changes, and ticks are remembered in this browser only.</More>
      {n > 0 && <pre id="commit-text" className="sr-only">{text()}</pre>}
    </details>
  )
}
