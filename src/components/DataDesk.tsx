// The data desk (#data-desk): "I want data on…". Pick a source (Spanish filed accounts, or European / US rounds), an
// industry and a group, and read how companies like yours actually did. Spain comes from SABI aggregates
// (src/lib/spain.ts), rounds from published medians (src/lib/benchmarks.ts). Charts are calm: no motion on numbers.
import { useState } from "react"
import { SHOW_SOURCES } from "@/lib/display"
import { PageHero, heroCta } from "@/components/PageHero"
import type { Model } from "@/lib/model"
import { INDUSTRIES, ROUNDS, SOURCES, convert, type RoundRow } from "@/lib/benchmarks"
import { SPAIN_META, SPAIN_SECTOR_INFO, breakEvenAge, spainSectorFor, type SpainCohort, type SpainRow } from "@/lib/spain"
import { usePlan, useSpainData } from "@/lib/paid"
import { Locked } from "@/components/Upgrade"
import { compact, pct } from "@/lib/format"
import { LineChart, type Series } from "@/components/LineChart"
import { Outcomes } from "@/components/Outcomes"

type Source = "spain" | "eu" | "us" | "outcomes"
const BLUE = "#2f55f2", ORANGE = "#e07a2e"
const AGES = Array.from({ length: 10 }, (_, i) => i)
const X = AGES.map(a => `Y${a + 1}`)
const eur = (v: number) => (v < 0 ? "−" : "") + compact(Math.abs(v), "€")
const at = (rows: SpainRow[], f: (r: SpainRow) => number | null) => AGES.map(a => { const r = rows.find(r => r.age === a); return r ? f(r) : null })

function Pills<T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 justify-self-start rounded-full bg-soft p-1">
        {options.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => set(k)}
            className={`rounded-full px-4 py-2 text-[14px] font-semibold ${value === k ? "bg-brand-blue text-white" : "rm-item text-foreground"}`}>{l}</button>
        ))}
      </div>
    </div>
  )
}

export function DataDesk({ m, industry, setIndustry, onTool }: { m: Model; industry: string; setIndustry: (v: string) => void; onTool: (tab: string) => void }) {
  const [source, setSource] = useState<Source>(m.region === "us" ? "us" : "spain")
  const [cohort, setCohort] = useState<SpainCohort | "both">("both")
  const [mine, setMine] = useState(true)
  const [age, setAge] = useState(1)
  const [table, setTable] = useState(false)
  const sectorId = spainSectorFor(industry), info = SPAIN_SECTOR_INFO[sectorId]
  const indLabel = INDUSTRIES.find(i => i.id === industry)?.label ?? "All industries"
  // the rows are Pro data from the server; free visitors see the filters and a lock where the charts go
  const spain = useSpainData()
  const plan = usePlan()
  const S = spain.status === "ready" ? spain.data[sectorId] : null
  const be = spain.status === "ready" ? breakEvenAge(spain.data, "raised", sectorId) : null

  // Spain series
  const cohorts: SpainCohort[] = cohort === "both" ? ["raised", "bootstrapped"] : [cohort]
  const name = (c: SpainCohort) => c === "raised" ? "Raised money" : "Bootstrapped"
  const color = (c: SpainCohort) => c === "raised" ? BLUE : ORANGE
  const mk = (f: (r: SpainRow) => number | null): Series[] => cohorts.map(c => ({ name: name(c), color: color(c), values: S ? at(S[c], f) : [] }))
  const r0 = m.base.rows[0]
  const myEbitda = r0 ? convert(r0.net * 12, m.ccy, "EUR") : null

  return (
    <main id="top">
      <PageHero kicker="Data desk" title="How companies like yours actually did."
        sub={`Filed accounts of ${SPAIN_META.companies.toLocaleString("en-GB")} Spanish tech companies, plus round medians for Europe and the US.`}
        aside={<div className="rounded-[22px] border border-white/60 bg-white/95 p-5 shadow-[0_30px_80px_-30px_hsl(230_34%_5%/.8)]"><div className="flex items-center gap-4 text-[13px] font-medium"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand-blue" />Raised money</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: ORANGE }} />Bootstrapped</span><span className="ml-auto font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Illustration</span></div><svg viewBox="0 0 300 120" className="mt-3 w-full" aria-hidden="true">{[30, 60, 90].map(y => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="hsl(var(--line))" strokeDasharray="2 4" />)}<path d="M0 104 C60 96 100 70 150 52 S240 20 300 12" fill="none" stroke={BLUE} strokeWidth="3" /><path d="M0 108 C70 104 120 92 170 84 S250 70 300 64" fill="none" stroke={ORANGE} strokeWidth="3" /></svg><div className="mt-1 flex justify-between font-mono text-[10px] text-muted-foreground"><span>Year 1</span><span>Year 3</span><span>Year 5</span></div></div>}>
        <button type="button" onClick={() => onTool("compare")} className={heroCta}>Compare in the tool</button>
      </PageHero>
      <div className="gutter pb-24 pt-12">

      {/* the filter row */}
      <div className="mt-10 grid gap-5 rounded-[28px] border-2 border-brand-blue bg-card p-5 shadow-[0_30px_60px_-36px_hsl(230_34%_11%/.35)] sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><b className="text-[22px] font-medium tracking-[-0.02em]">I want data on…</b>{SHOW_SOURCES && <span className="text-[12px] text-muted-foreground">{source === "spain" ? SPAIN_META.source : source === "eu" ? "PitchBook European VC Valuations, 2025" : source === "outcomes" ? "S-1 filings (via Blossom Street Ventures), press and founder post-mortems" : "Carta Round Benchmarking, Q3 2025–Q2 2026"}</span>}</div>
        <div className="flex flex-wrap gap-x-8 gap-y-5">
          <Pills label="Source" value={source} set={setSource} options={[["spain", "Spain · filed accounts"], ["eu", "Europe · rounds"], ["us", "US · rounds"], ["outcomes", "Winners vs shutdowns"]]} />
          {source !== "outcomes" && <label className="grid gap-2 text-[13px] font-medium text-muted-foreground">Industry
            <select value={industry} onChange={e => setIndustry(e.target.value)} className="min-h-[44px] rounded-full border border-line bg-soft px-4 text-[15px] font-semibold text-foreground outline-none focus:border-brand-blue">
              {INDUSTRIES.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
            </select>
          </label>}
          {source === "spain" && <Pills label="Companies that" value={cohort} set={setCohort} options={[["both", "Both"], ["raised", "Raised money"], ["bootstrapped", "Bootstrapped"]]} />}
        </div>
        {source === "spain" && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-4 text-[14px]">
            <span className="text-muted-foreground">Spanish sector: <b className="text-foreground">{info.label}</b> · {info.cnae} · {info.companies.toLocaleString("en-GB")} companies</span>
            <label className="inline-flex items-center gap-2 font-medium"><input type="checkbox" checked={mine} onChange={e => setMine(e.target.checked)} className="size-4 accent-[hsl(229_87%_54%)]" />Show {m.name}</label>
            {mine && <label className="inline-flex items-center gap-2 text-muted-foreground">in its
              <select value={age} onChange={e => setAge(Number(e.target.value))} className="rounded-full border border-line bg-soft px-3 py-1.5 font-semibold text-foreground">{AGES.map(a => <option key={a} value={a}>year {a + 1}</option>)}</select>
            </label>}
            <button type="button" onClick={() => setTable(t => !t)} aria-pressed={table} className="rm-item ml-auto rounded-full px-4 py-2 font-semibold">{table ? "Show charts" : "Show as a table"}</button>
          </div>
        )}
      </div>

      {source === "spain" && !S ? (
        <div className="mt-6">{spain.status === "loading" ? <div className="h-[260px] animate-pulse rounded-[24px] bg-card" aria-busy="true" /> : spain.status === "error"
          ? <p className="rounded-[24px] border border-line bg-card p-5 text-[14px] text-muted-foreground" role="status">{spain.error ?? "Couldn't load the benchmarks."} Reload to try again.</p>
          : <Locked feature="benchmarks" title={`EBITDA, profitability and team size for ${info.companies.toLocaleString("en-GB")} Spanish ${info.label.toLowerCase()} companies, year by year`} />}</div>
      ) : source === "spain" && S ? (
        table ? <SpainTable rows={cohorts.map(c => ({ c: name(c), rows: S[c] }))} /> : (
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
            <div className="min-w-0 lg:col-span-2">
              <LineChart title="Median EBITDA (€ a year)" series={mk(r => r.ebitda[2])} xLabels={X} format={eur}
                you={mine && myEbitda != null ? { x: age, y: myEbitda, label: `${m.name} (run-rate)` } : null} note="The middle company each year; half do better, half worse. Blank years have under 25 companies." />
            </div>
            <LineChart title="Share with positive EBITDA" series={mk(r => r.profitable)} xLabels={X} format={v => pct(v, 0)} min={0} max={1}
              note={be == null ? "Most that raised money don't reach positive EBITDA within 10 years." : `Most that raised money reach positive EBITDA by year ${be + 1}.`} />
            <LineChart title="Typical team (median employees)" series={mk(r => r.staff)} xLabels={X} format={v => String(Math.round(v))} min={0} />
          </div>
        )
      ) : source === "outcomes" ? (plan.features.benchmarks ? <Outcomes m={m} /> : <div className="mt-6"><Locked feature="benchmarks" title="Growth, margins, burn and funding of software IPOs next to startups that shut down, with your numbers on the same lines" /></div>)
      : source !== "spain" && plan.features.benchmarks ? <Rounds region={source} industry={industry} label={indLabel} m={m} />
        : <div className="mt-6"><Locked feature="benchmarks" title={`Seed and Series A medians for ${indLabel === "All industries" ? "every industry" : indLabel}, next to your round`} /></div>}

      {source !== "outcomes" && <p className="mt-8 max-w-[80ch] text-[13px] leading-relaxed text-muted-foreground">
        {source === "spain"
          ? <>Active Spanish companies with CNAE 62, 63 or 72, founded since 2015, with at least €50k revenue. "Raised money" means at least €250k of new equity in the last five filed years. Ages with fewer than 25 companies are left blank. Companies that closed are missing, so the real odds are harsher.</>
          : <>Published medians from priced rounds, not winners only. Above or below the median isn't good or bad on its own: a higher valuation means less dilution now and a higher bar at the next round.</>}
      </p>}
      </div>
    </main>
  )
}

function SpainTable({ rows }: { rows: { c: string; rows: SpainRow[] }[] }) {
  return (
    <div className="mt-6 grid gap-4">
      {rows.map(({ c, rows }) => (
        <div key={c} className="overflow-x-auto rounded-[24px] border border-line bg-card p-4">
          <table className="w-full min-w-[620px] text-[14px]">
            <caption className="pb-2 text-left text-[16px] font-semibold">{c}</caption>
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2 font-medium">Year</th><th className="py-2 text-right font-medium">Companies</th><th className="py-2 text-right font-medium">Positive EBITDA</th><th className="py-2 text-right font-medium">EBITDA p25</th><th className="py-2 text-right font-medium">Median</th><th className="py-2 text-right font-medium">p75</th><th className="py-2 text-right font-medium">Team</th></tr></thead>
            <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:py-2">
              {rows.map(r => <tr key={r.age}><td>Year {r.age + 1}</td><td className="text-right font-mono">{r.n.toLocaleString("en-GB")}</td><td className="text-right font-mono">{pct(r.profitable, 0)}</td><td className="text-right font-mono">{eur(r.ebitda[1])}</td><td className="text-right font-mono font-semibold">{eur(r.ebitda[2])}</td><td className="text-right font-mono">{eur(r.ebitda[3])}</td><td className="text-right font-mono">{r.staff ?? "—"}</td></tr>)}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

/** Round medians for one industry: seed and Series A side by side, with the founder's own round as a third bar. */
function Rounds({ region, industry, label, m }: { region: "eu" | "us"; industry: string; label: string; m: Model }) {
  const ind = INDUSTRIES.find(i => i.id === industry) ?? INDUSTRIES[0]
  const key = region === "us" ? ind.us : ind.eu
  const row: RoundRow = ROUNDS[region][key] ?? ROUNDS[region].all
  const proxy = region === "us" ? ind.usProxy : ind.euProxy
  const sym = region === "us" ? "$" : "€", ccy = region === "us" ? "USD" : "EUR"
  const you = { round: convert(m.raise, m.ccy, ccy), pre: convert(m.pre, m.ccy, ccy) }
  const metrics: { k: "round" | "pre" | "dilution"; label: string; you: number | null }[] = [
    { k: "round", label: "Round size", you: you.round },
    { k: "pre", label: "Pre-money valuation", you: you.pre },
    { k: "dilution", label: "Dilution (share sold)", you: m.raise > 0 ? m.pr.newInvestorPct : null },
  ]
  return (
    <div className="mt-6 grid gap-4">
      <div className="text-[14px] text-muted-foreground">{row.label}, {region === "us" ? "US" : "Europe"}{proxy ? ` · ${proxy}` : ""}{row.note ? ` · ${row.note}` : ""}</div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-4">
        {metrics.map(mt => {
          const bars = [
            { l: "Seed", v: row.seed[mt.k], src: row.seed.src, tone: "bg-brand-blue" },
            { l: "Series A", v: row.seriesA[mt.k], src: row.seriesA.src, tone: "bg-[hsl(229_60%_32%)]" },
            { l: `${m.name} (you)`, v: mt.you, src: "", tone: "bg-transparent border-2 border-navy" },
          ]
          const top = Math.max(...bars.map(b => b.v ?? 0), 1)
          const fmt = (v: number) => mt.k === "dilution" ? pct(v) : compact(v, sym)
          return (
            <figure key={mt.k} className="m-0 grid content-start gap-3 rounded-[24px] border border-line bg-card p-5">
              <figcaption className="text-[16px] font-semibold">{mt.label}</figcaption>
              {bars.map(b => (
                <div key={b.l} className="grid gap-1">
                  <div className="flex justify-between gap-3 text-[13px]"><span className="text-muted-foreground">{b.l}</span><b className="font-mono font-medium">{b.v == null ? "not published" : fmt(b.v)}</b></div>
                  <div className="h-3 rounded-full bg-soft"><div className={`h-3 rounded-full ${b.tone}`} style={{ width: `${b.v == null ? 0 : Math.max(2, (b.v / top) * 100)}%` }} /></div>
                </div>
              ))}
              <div className="flex flex-wrap gap-x-3 text-[12px] text-muted-foreground">
                {SHOW_SOURCES && [...new Set([row.seed.src, row.seriesA.src])].map(s => SOURCES[s] && <a key={s} href={SOURCES[s].url} target="_blank" rel="noopener" className="underline">{SOURCES[s].title}</a>)}
              </div>
            </figure>
          )
        })}
      </div>
      <p className="text-[13px] text-muted-foreground">Comparing {label.toLowerCase() === "all industries" ? "all industries" : label}. Your round is converted at the ECB rate where your currency differs.</p>
    </div>
  )
}
