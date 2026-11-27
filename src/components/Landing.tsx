import { useRef, useState } from "react"
import { money, compact, pct, fileStem } from "@/lib/format"
import type { Inputs, Model } from "@/lib/model"
import { templateFile, readTemplate, exportFile, offer } from "@/lib/sheets"
import { openQuickStart } from "@/components/QuickStart"
import { openUpgrade, usePlan } from "@/lib/paid"

const H2 = "text-[clamp(32px,4.4vw,54px)] font-semibold leading-[1.02] tracking-[-0.04em]"
const SIDE = "max-w-[34ch] text-[clamp(17px,1.7vw,20px)] leading-snug text-muted-foreground"

/** Practice mode: four sliders on the real inputs, a goal that turns green, and everything on the page follows. */
export function Practice({ m, x, base, set, reset }: { m: Model; x: Inputs; base: Inputs; set: <K extends keyof Inputs>(k: K) => (v: Inputs[K]) => void; reset: () => void }) {
  const s = m.sym
  const nice = (v: number) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.max(1, p) }
  const rMax = Math.max(1000000, base.raise * 3), cMax = Math.max(20000, base.costs * 3), pMax = Math.max(4000000, base.pre * 3)
  const sl: { k: keyof Inputs; label: string; v: number; max: number; step: number; show: string }[] = [
    { k: "raise", label: "Raise", v: x.raise, max: rMax, step: nice(rMax / 100), show: money(x.raise, s) },
    { k: "costs", label: "Costs / month", v: x.costs, max: cMax, step: nice(cMax / 100), show: money(x.costs, s) },
    { k: "growth", label: "Growth / month", v: x.growth, max: 40, step: 0.5, show: `${x.growth}%` },
    { k: "pre", label: "Pre-money", v: x.pre, max: pMax, step: nice(pMax / 100), show: money(x.pre, s) },
  ]
  const keep = m.pr.founderPct, run = m.alive ? Infinity : m.runway
  const won = run >= 24 && keep >= 0.7 && m.raise > 0
  return (
    <div className="grid gap-5 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-brand-blue">Practice mode · {m.name}</div>
          <h3 className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em]">Move the numbers. The page moves with them.</h3>
        </div>
        <div className={`flex items-center gap-2.5 rounded-full px-3.5 py-2 text-[13px] ${won ? "bg-ok-soft text-ok" : "bg-soft text-muted-foreground"}`} aria-live="polite">
          <span className={`size-2.5 rounded-full ${won ? "bg-ok shadow-[0_0_0_4px_hsl(var(--ok)/.15)]" : "bg-muted-foreground/40"}`} />
          {won ? `Done: ${m.alive ? "never runs out" : `${m.runway} months`}, you keep ${Math.round(keep * 100)}%.` : `Goal: 24 months, keep 70% (now ${m.alive ? "∞" : m.runway} mo, ${Math.round(keep * 100)}%)`}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {sl.map(o => (
          <label key={o.k} className="grid gap-2 text-[13px] text-muted-foreground">
            <span className="flex items-baseline justify-between gap-2">{o.label}<b className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">{o.show}</b></span>
            <input type="range" min={0} max={o.max} step={o.step} value={Math.min(o.v, o.max)} onChange={e => set(o.k)(Number(e.target.value) as any)} className="h-6 w-full accent-[hsl(229_87%_54%)]" />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
        <span>Same engine as the full tool below. Every figure on the page updates.</span>
        <button type="button" onClick={reset} className="rounded-full border border-line bg-card px-3 py-1 font-semibold text-foreground">Reset</button>
      </div>
    </div>
  )
}

/** One sentence (Linear two-tone) and three cards. The third card is the real one-pager, drawn small with live numbers. */
export function Idea({ m }: { m: Model }) {
  const s = m.sym
  const rows = m.funds.rows.filter(r => r.pct > 0).slice(0, 3)
  return (
    <section className="gutter py-20 md:py-24">
      <p className="m-0 max-w-[22ch] text-[clamp(30px,4.2vw,52px)] font-semibold leading-[1.08] tracking-[-0.035em]">Investors don't fund an amount. <span className="text-muted-foreground/75">They fund what it gets you to.</span></p>
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        <Fig n="0.1" title="See the cycle ahead" text="When cash runs out, and when to raise.">
          <svg viewBox="0 0 260 150" className="h-full w-full" aria-hidden="true"><path d="M10 20 C90 30 160 80 240 140" fill="none" stroke="hsl(var(--brand-blue))" strokeWidth="2.5" /><path d="M10 20 C100 26 180 60 250 110" fill="none" stroke="hsl(var(--brand-mint))" strokeWidth="2" /><path d="M10 20 C80 40 130 100 190 145" fill="none" stroke="hsl(32 90% 55%)" strokeWidth="2" /><line x1="160" y1="6" x2="160" y2="145" stroke="hsl(var(--muted-foreground))" strokeOpacity=".4" strokeDasharray="3 4" /></svg>
        </Fig>
        <Fig n="0.2" title="Plan every penny" text="Each hire and cost, by month.">
          <svg viewBox="0 0 260 150" className="h-full w-full" aria-hidden="true">{[["--brand-blue", 120], ["--brand-violet", 70], ["--brand-mint", 150], ["--amber", 36]].map(([c, w], i) => <g key={i}><rect x="20" y={22 + i * 34} width="220" height="14" rx="7" fill="hsl(var(--soft))" /><rect x="20" y={22 + i * 34} width={w as number} height="14" rx="7" fill={`hsl(var(${c}))`} /></g>)}</svg>
        </Fig>
        <Fig n="0.3" title="Send it" text="A slide and a one-pager with your numbers.">
          <div className="relative h-full w-full" aria-hidden="true">
            <div className="absolute left-1/2 top-5 grid w-[180px] -translate-x-[82%] -rotate-[5deg] gap-1.5 rounded-md border-t-4 border-t-brand-blue bg-card p-3 shadow-[0_12px_26px_-14px_hsl(230_34%_11%/.4)]">
              <span className="text-[6.5px] font-bold uppercase tracking-[0.1em] text-brand-blue">{m.name} · Use of funds</span>
              <b className="text-[12px] leading-tight">{m.raise > 0 ? `${compact(m.raise, s)} buys ${m.alive ? "a plan that lasts" : `${m.runway} months`}` : "No raise yet"}</b>
              <span className="mt-6 flex h-[5px] gap-[2px] overflow-hidden rounded-full">{rows.map(r => <i key={r.key} style={{ flex: r.pct, background: r.color }} />)}</span>
            </div>
            <div className="absolute left-1/2 top-1 w-[200px] -translate-x-[38%] rotate-[1.5deg] rounded-[10px] bg-card p-3 shadow-[0_1px_2px_hsl(230_34%_11%/.06),0_16px_32px_-14px_hsl(230_34%_11%/.35)]">
              <div className="flex items-end justify-between border-b pb-1.5"><div><div className="font-mono text-[6px] uppercase tracking-[0.1em] text-brand-blue">Round summary</div><div className="text-[15px] font-semibold leading-tight tracking-[-0.03em]">{m.name}</div></div><span className="font-mono text-[6px] uppercase text-muted-foreground">{new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span></div>
              <div className="mt-1.5 grid grid-cols-4 gap-1">{[[compact(m.raise, s), "Raising"], [compact(m.pre, s), "Pre-money"], [m.alive ? "∞" : String(m.runway), "Months"], [`${Math.round(m.pr.founderPct * 100)}%`, "You keep"]].map(([v, l]) => <div key={l} className="rounded bg-soft px-1 py-1"><b className="block text-[10px] font-semibold leading-tight tracking-[-0.03em]">{v}</b><span className="text-[5.5px] text-muted-foreground">{l}</span></div>)}</div>
              <div className="mt-1.5 font-mono text-[6px] uppercase tracking-[0.1em] text-brand-blue">Use of funds</div>
              {rows.map(r => <div key={r.key} className="grid grid-cols-[auto_1fr_22px_40px] items-center gap-1 border-b text-[7px] leading-[1.9]"><i className="size-[5px] rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span><span className="text-right">{r.pct}%</span><span className="text-right font-mono">{compact(r.amt, s)}</span></div>)}
              <div className="mt-1 text-[7px]"><span className="font-mono text-[6px] uppercase tracking-[0.1em] text-brand-blue">Milestone</span> {m.target > 0 ? `${compact(m.target, s)} MRR${m.alive ? "" : ` · raise by month ${m.raiseBy}`}` : "not set"}</div>
            </div>
          </div>
        </Fig>
      </div>
    </section>
  )
}
function Fig({ n, title, text, children }: { n: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Fig {n}</div>
      <div className="my-5 h-[160px]">{children}</div>
      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-1 text-[15px] text-muted-foreground">{text}</p>
    </div>
  )
}

export function SectionHead({ id, title, side, children }: { id?: string; title: string; side?: string; children?: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-20 grid gap-3 md:grid-cols-2 md:gap-10">
      <h2 className={H2}>{title}</h2>
      <div>{side && <p className={SIDE}>{side}</p>}{children}</div>
    </div>
  )
}

export function BobIntro() {
  const traits: [string, string, string, string][] = [
    ["1", "Short and frank", "Two lines, then the number.", "bg-sky text-brand-blue"],
    ["✓", "Never makes up a number", "Every figure comes from your forecast.", "bg-ok-soft text-ok"],
    ["↗", "Shows what he checked", "Small ticks under each answer.", "bg-[hsl(247_79%_95%)] text-[hsl(247_50%_40%)]"],
    ["⏎", "You decide", "Nothing changes until you press Apply.", "bg-warn-soft text-warn"],
  ]
  return (
    <div className="grid content-start gap-3">
      {traits.map(([i, t, d, c]) => (
        <div key={t} className="grid grid-cols-[34px_1fr] gap-3 rounded-[18px] bg-card lift p-4">
          <span className={`grid size-[34px] place-items-center rounded-[10px] font-bold ${c}`}>{i}</span>
          <div><b className="block font-semibold">{t}</b><span className="text-[14px] text-muted-foreground">{d}</span></div>
        </div>
      ))}
    </div>
  )
}

/** Spreadsheet in and out: template, drop to import, export with formulas. */
export function Sheets({ m, x, onImport }: { m: Model; x: Inputs; onImport: (patch: Partial<Inputs>, keys: (keyof Inputs)[], file: string) => void }) {
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState("")
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const plan = usePlan()
  const run = async (what: string, f: () => Promise<string>) => { setBusy(what); setMsg(""); try { setMsg(await f()) } catch (e: any) { setMsg(e?.message || "Something went wrong.") } finally { setBusy("") } }
  const read = (file: File) => run("import", async () => {
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return "Use the template (.xlsx) or a CSV with the same rows. Decks go in the Numbers screen."
    const r = await readTemplate(file)
    if (!r) return "That file doesn't use the template's rows. Download the template, paste your numbers into the \"Your number\" column, and drop it back."
    onImport(r.patch, r.keys, file.name)
    return `Imported ${r.keys.length} number${r.keys.length === 1 ? "" : "s"} from ${file.name}. Each is tagged "Deck" with the file name.`
  })
  const steps = [
    { n: "01", t: "Download the template", d: "Your current numbers, ready to edit.", file: "raise-maths-template.xlsx", c: "bg-[hsl(152_60%_40%)]",
      btn: "Download", on: () => run("tpl", async () => offer("raise-maths-template.xlsx", await templateFile(x))) },
    { n: "02", t: "Drop it in", d: "Fill the \"Your number\" column.", file: "Tagged with the file name", c: "bg-brand-blue",
      btn: "Choose file", on: () => input.current?.click() },
    { n: "03", t: "Export any time", d: "Cash flow by month and year, bear and bull cases, all with live formulas.", file: `${fileStem(m.name)}-forecast.xlsx`, c: "bg-[hsl(152_60%_40%)]",
      btn: plan.features.exports ? "Export" : "Export · Pro",
      on: () => plan.features.exports ? run("exp", async () => offer(`${fileStem(m.name)}-forecast.xlsx`, await exportFile(m))) : openUpgrade("exports") },
  ]
  return (
    <div onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) read(f) }}>
      <div className={`mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 rounded-[22px] transition-colors md:grid-cols-3 ${over ? "bg-sky p-3" : ""}`}>
        {steps.map(st => (
          <div key={st.n} className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-1 rounded-[18px] bg-card lift p-5">
            <span className="font-mono text-[12px] text-muted-foreground">{st.n}</span>
            <b className="mt-2 font-semibold">{st.t}</b>
            <span className="text-[14px] text-muted-foreground">{st.d}</span>
            <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-soft px-3 py-2.5 font-mono text-[12px]"><i className={`h-[26px] w-[22px] shrink-0 rounded ${st.c}`} /><span className="min-w-0 truncate">{st.file}</span></div>
            <button type="button" onClick={st.on} disabled={!!busy} className="mt-3 justify-self-start rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-ink-fg disabled:opacity-50">{busy && ((st.n === "01" && busy === "tpl") || (st.n === "02" && busy === "import") || (st.n === "03" && busy === "exp")) ? "Working…" : st.btn}</button>
          </div>
        ))}
      </div>
      <input ref={input} type="file" accept=".xlsx,.xls,.csv" className="sr-only" aria-label="Upload a cash-flow spreadsheet (.xlsx, .xls or .csv)" onChange={e => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = "" }} />
      {msg && <p className="mt-3 text-[13px] text-muted-foreground" role="status">{msg}</p>}
    </div>
  )
}

export function Closing() {
  return (
    <section className="gutter py-24 text-center">
      <h2 className="text-[clamp(38px,6vw,72px)] font-semibold leading-none tracking-[-0.045em]">Walk in knowing your numbers.</h2>
      <button type="button" onClick={openQuickStart} className="mt-8 inline-flex rounded-full bg-brand-blue px-6 py-3 text-[15px] font-semibold text-white shadow-[0_10px_30px_-12px_hsl(229_87%_50%/.8)]">Start in 60 seconds →</button>
    </section>
  )
}

export const fmtKeep = (m: Model) => pct(m.pr.founderPct, 0)
