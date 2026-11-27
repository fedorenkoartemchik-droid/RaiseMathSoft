// Data desk view: "Winners vs shutdowns". Two groups of real companies (src/lib/outcomes.ts) and the ratios that tell
// them apart, each drawn as a strip of dots (one dot per company) so the reader sees the spread and the count, not
// just a median. A comparison of medians only appears when both sides have MIN_N or more cases; below that the few
// shutdown cases are named one by one. Colours match the rest of the desk: blue = IPO, orange = shutdown.
import { useMemo, useState } from "react"
import type { Model } from "@/lib/model"
import { SHOW_SOURCES } from "@/lib/display"
import { MIN_N, OUTCOMES, OUTCOME_CONTEXT, RATIOS, countBy, spread, type Ending, type RatioId, type Spread } from "@/lib/outcomes"
import { compact, pct } from "@/lib/format"

const BLUE = "#2f55f2", ORANGE = "#e07a2e"
const SHOWN: RatioId[] = ["growth", "grossMargin", "lossToRevenue", "burnMultiple", "raisedToRevenue"]

const fmtX = (v: number) => v >= 100 ? `${Math.round(v)}×` : v >= 10 ? `${v.toFixed(0)}×` : `${v.toFixed(2).replace(/0$/, "")}×`
function fmt(id: RatioId, v: number) {
  const r = RATIOS.find(r => r.id === id)!
  return r.fmt === "pct" ? pct(v, 0) : r.fmt === "x" ? fmtX(v) : r.fmt === "years" ? `${Math.round(v)} yrs` : compact(v, "$")
}

/** The founder's own value on the same ratio, from the model, where the tool has one. */
function mine(m: Model, id: RatioId): number | null {
  if (id === "growth") return m.mrr > 0 ? Math.pow(1 + m.growth / 100, 12) - 1 : null
  if (id === "grossMargin") return m.mrr > 0 ? m.margin / 100 : null
  if (id === "burnMultiple") return isFinite(m.burnMultiple) && m.burnMultiple > 0 ? m.burnMultiple : null
  return null
}

function Strip({ id, ipo, down, you, youLabel }: { id: RatioId; ipo: Spread; down: Spread; you: number | null; youLabel: string }) {
  const r = RATIOS.find(r => r.id === id)!
  const log = r.fmt === "x"
  const all = [...ipo.values, ...down.values].map(x => x.v).concat(you != null ? [you] : [])
  const lo0 = log ? Math.max(0.01, Math.min(...all.filter(v => v > 0))) : Math.min(0, ...all)
  const hi0 = Math.max(...all)
  const lo = log ? Math.pow(10, Math.floor(Math.log10(lo0))) : lo0, hi = log ? Math.pow(10, Math.ceil(Math.log10(hi0))) : hi0 * 1.05 || 1
  const x = (v: number) => {
    const t = log ? (Math.log10(Math.max(v, lo)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) : (v - lo) / (hi - lo)
    return `${Math.min(100, Math.max(0, t * 100))}%`
  }
  const ticks = log ? Array.from({ length: Math.round(Math.log10(hi / lo)) + 1 }, (_, i) => lo * Math.pow(10, i)) : [lo, (lo + hi) / 2, hi]
  const row = (s: Spread, color: string, label: string) => (
    <div className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-3">
      <span className="text-[12px] font-medium text-muted-foreground">{label} <span className="font-mono">({s.n})</span></span>
      <div className="relative h-7">
        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
        {s.n >= MIN_N && <div className="absolute top-1/2 h-3 -translate-y-1/2 rounded-full opacity-20" style={{ left: x(s.p25), width: `calc(${x(s.p75)} - ${x(s.p25)})`, background: color }} />}
        {s.values.map(d => <span key={d.id} title={`${d.name}: ${fmt(id, d.v)}`} className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white" style={{ left: x(d.v), background: color, opacity: 0.85 }} />)}
        {s.n >= MIN_N && <span className="absolute top-0 h-7 w-0.5 -translate-x-1/2 rounded bg-foreground" style={{ left: x(s.median) }} title={`median ${fmt(id, s.median)}`} />}
      </div>
    </div>
  )
  return (
    <div className="grid gap-1.5">
      {row(ipo, BLUE, "IPO")}
      {row(down, ORANGE, "Shut down")}
      {you != null && (
        <div className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-3">
          <span className="truncate text-[12px] font-medium text-muted-foreground">{youLabel}</span>
          <div className="relative h-7"><div className="absolute inset-x-0 top-1/2 h-px bg-line" /><span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-navy bg-card" style={{ left: x(you) }} title={`${youLabel}: ${fmt(id, you)}`} /></div>
        </div>
      )}
      <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3"><span /><div className="relative h-4 font-mono text-[10px] text-muted-foreground">{ticks.map((t, i) => <span key={i} className="absolute -translate-x-1/2" style={{ left: x(t) }}>{fmt(id, t)}</span>)}</div></div>
    </div>
  )
}

function Card({ id, m }: { id: RatioId; m: Model }) {
  const r = RATIOS.find(r => r.id === id)!
  const ipo = spread("ipo", id), down = spread("shutdown", id)
  const you = mine(m, id)
  const both = ipo.n >= MIN_N && down.n >= MIN_N
  const few = down.n > 0 && down.n < MIN_N
  return (
    <figure className="m-0 grid content-start gap-3 rounded-[24px] border border-line bg-card p-5">
      <figcaption className="grid gap-1">
        <b className="text-[16px] font-semibold">{r.label}</b>
        <span className="text-[13px] leading-snug text-muted-foreground">{r.plain}</span>
      </figcaption>
      {ipo.n + down.n > 0 ? <Strip id={id} ipo={ipo} down={down} you={you} youLabel={`${m.name} (you)`} /> : null}
      <div className="grid gap-1 text-[13px] leading-snug">
        {ipo.n >= MIN_N && <p className="m-0"><span className="font-semibold" style={{ color: BLUE }}>IPO:</span> middle company {fmt(id, ipo.median)}; half sit between {fmt(id, ipo.p25)} and {fmt(id, ipo.p75)}.</p>}
        {both && <p className="m-0"><span className="font-semibold" style={{ color: ORANGE }}>Shut down:</span> middle company {fmt(id, down.median)}; half between {fmt(id, down.p25)} and {fmt(id, down.p75)}.</p>}
        {few && <p className="m-0"><span className="font-semibold" style={{ color: ORANGE }}>Shut down:</span> only {down.n} published this — {down.values.map(d => `${d.name} ${fmt(id, d.v)}`).join(", ")}. Too few for a typical value.</p>}
        {down.n === 0 && <p className="m-0 text-muted-foreground">No shutdown in the set published this number.</p>}
      </div>
    </figure>
  )
}

export function Outcomes({ m }: { m: Model }) {
  const [show, setShow] = useState<Ending | "all">("all")
  const [open, setOpen] = useState(false)
  const list = useMemo(() => OUTCOMES.filter(c => show === "all" || c.ending === show).sort((a, b) => (b.raised ?? b.revenue ?? 0) - (a.raised ?? a.revenue ?? 0)), [show])
  const nIpo = countBy("ipo"), nDown = countBy("shutdown")
  const bm = spread("ipo", "burnMultiple"), downBm = spread("shutdown", "burnMultiple"), loss = spread("ipo", "lossToRevenue"), gr = spread("ipo", "growth")
  const C = OUTCOME_CONTEXT

  return (
    <div className="mt-6 grid gap-6">
      <div className="grid gap-3 rounded-[24px] border border-line bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
          <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: BLUE }} /><b>{nIpo}</b> software companies at their IPO</span>
          <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: ORANGE }} /><b>{nDown}</b> startups that shut down</span>
        </div>
        <p className="m-0 max-w-[75ch] text-[15px] leading-relaxed">
          What the winners had in common: half grew revenue faster than <b>{pct(gr.median, 0)}</b> a year, half lost less than <b>{Math.round(loss.median * 100)} cents</b> per dollar of revenue,
          and half had a burn multiple under <b>{bm.median.toFixed(1)}</b>. {downBm.n > 0 && <>The only shutdowns that published enough to work out a burn multiple ({downBm.values.map(d => `${d.name} ${fmt("burnMultiple", d.v)}`).join(", ")}) {downBm.n === 1 ? "is" : "are all"} above that middle value, but {downBm.n} {downBm.n === 1 ? "case proves" : "cases prove"} nothing on {downBm.n === 1 ? "its" : "their"} own.</>}
        </p>
        <ul className="m-0 grid gap-1 pl-5 text-[13px] text-muted-foreground">
          <li>{C.shutdownsCarta.text}</li>
          <li>{C.earlyStage.text}</li>
          <li>{C.ipoRaisedToArr.text}</li>
        </ul>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(360px,100%),1fr))] gap-4">
        {SHOWN.map(id => <Card key={id} id={id} m={m} />)}
      </div>

      <div className="overflow-x-auto rounded-[24px] border border-line bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <b className="text-[16px] font-semibold">Every company in the set</b>
          <div role="group" aria-label="Show" className="inline-flex gap-1 rounded-full bg-soft p-1">
            {([["all", "All"], ["ipo", "IPO"], ["shutdown", "Shut down"]] as const).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${show === k ? "bg-brand-blue text-white" : "rm-item"}`}>{l}</button>
            ))}
          </div>
        </div>
        <table className="w-full min-w-[640px] text-[13px]">
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2 font-medium">Company</th><th className="py-2 font-medium">Ending</th><th className="py-2 font-medium">Sector</th><th className="py-2 font-medium">Country</th><th className="py-2 text-right font-medium">Years</th><th className="py-2 text-right font-medium">Raised</th><th className="py-2 text-right font-medium">Yearly revenue</th></tr></thead>
          <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:py-2">
            {(open ? list : list.slice(0, 12)).map(c => { const sym = c.ccy === "EUR" ? "€" : "$"; return (
              <tr key={c.id} title={[c.note, c.bound].filter(Boolean).join(" · ") || undefined}>
                <td className="font-medium">{SHOW_SOURCES ? <a href={c.cites[0].url} target="_blank" rel="noopener" className="underline">{c.name}</a> : c.name}</td>
                <td><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: c.ending === "ipo" ? BLUE : ORANGE }} />{c.ending === "ipo" ? "IPO" : "Shut down"}{c.ended ? ` ${c.ended}` : ""}</span></td>
                <td>{c.sector}</td><td>{c.country}</td>
                <td className="text-right font-mono">{c.founded && c.ended ? c.ended - c.founded : "—"}</td>
                <td className="text-right font-mono">{c.raised ? (c.bound?.startsWith("raised") ? "< " : "") + compact(c.raised, sym) : "—"}</td>
                <td className="text-right font-mono">{c.revenue ? (c.bound?.startsWith("revenue") ? "< " : "") + compact(c.revenue, sym) : "—"}</td>
              </tr>
            ) })}
          </tbody>
        </table>
        {list.length > 12 && <button type="button" onClick={() => setOpen(o => !o)} className="rm-item mt-3 rounded-full border border-line px-4 py-2 text-[13px] font-semibold">{open ? "Show fewer" : `Show all ${list.length}`}</button>}
      </div>

      <p className="m-0 max-w-[80ch] text-[13px] leading-relaxed text-muted-foreground">
        IPO figures are from each company's S-1 for the year before listing; private-equity buyouts that re-listed are left out. The loss uses operating income, which counts share-based pay, so it reads higher than cash burn.
        Shutdown figures are what the press or the founders published; most never publish revenue, so those ratios rest on a handful of cases and are named one by one.
        Both groups are survivors of their own kind: big enough to list, or big enough to be reported when they closed. This shows what the two groups looked like, not a recipe that causes either ending.
      </p>
    </div>
  )
}
