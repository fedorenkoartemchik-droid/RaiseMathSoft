import { More } from "@/components/ui/more"
import { SHOW_SOURCES } from "@/lib/display"
import { useMemo } from "react"
import { money, pct, int } from "@/lib/format"
import { INDUSTRIES, SOURCES, benchmark, position, type Stage, type Bench } from "@/lib/benchmarks"
import type { Model } from "@/lib/model"
import { usePlan } from "@/lib/paid"
import { Locked } from "@/components/Upgrade"

export function Src({ href, children }: { href: string; children: React.ReactNode }) {
  if (!SHOW_SOURCES) return null
  return <a href={href} target="_blank" rel="noopener" className="underline decoration-line underline-offset-2 hover:text-foreground">{children}</a>
}

type BenchProps = { m: Model; industry: string; setIndustry: (v: string) => void; stage: Stage; setStage: (s: Stage) => void; hidePicker?: boolean }

/** Round benchmarks for Pro users. The medians themselves are public figures (Carta, PitchBook); the comparison is the
 *  paid part, so this gate is in the page only. */
export function BenchCard(p: BenchProps) {
  const plan = usePlan()
  return plan.features.benchmarks ? <BenchCompare {...p} /> : <Locked feature="benchmarks" title="Your round against seed and Series A medians" body="Round size, pre-money, dilution and founders' stake next to the published medians for your industry (Carta, PitchBook)." />
}

function BenchCompare({ m, industry, setIndustry, stage, setStage, hidePicker }: BenchProps) {
  const b: Bench = useMemo(() => benchmark(m.region, industry, stage,
    { raise: m.raise, pre: m.pre, post: m.post, dilution: m.pr.newInvestorPct, founderPct: m.pr.founderPct }, m.ccy), [m, industry, stage])
  const bsym = b.currency === "USD" ? "$" : "€"
  const fmt = (x: number, kind: "money" | "pct") => kind === "pct" ? pct(x) : money(x, bsym)
  const toneCls: Record<string, string> = { mid: "bg-ok-soft text-ok", high: "bg-sky text-brand-blue", low: "bg-peach text-[hsl(22_80%_30%)]" }
  const stages: [Stage, string][] = [["preseed", "Pre-seed"], ["seed", "Seed"], ["seriesA", "Series A"]]
  return (
    <div className="grid gap-4 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-medium text-muted-foreground">How does this raise compare?</div>
          <div className="mt-0.5 text-[clamp(19px,2.2vw,23px)] font-semibold leading-tight tracking-[-0.025em]">Against {b.industry.toLowerCase() === "all industries" ? "all" : b.industry} startups in {b.region === "us" ? "the US" : "Europe"}</div>
        </div>
        <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold">Benchmark</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {!hidePicker && <>
          <label className="sr-only" htmlFor="industry">Industry</label>
          <select id="industry" value={industry} onChange={e => setIndustry(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-full border border-transparent bg-soft px-4 text-sm font-semibold outline-none focus:border-brand-blue sm:flex-none">
            {INDUSTRIES.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </>}
        <div className="inline-flex rounded-full bg-soft p-1" role="group" aria-label="Round stage">
          {stages.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={stage === k} onClick={() => setStage(k)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${stage === k ? "bg-ink text-ink-fg" : "text-muted-foreground"}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-3">
        {b.metrics.map(x => {
          const pos = position(x.you, x.median, x.kind)
          const scale = Math.max(x.you, x.median) * 1.25
          const w = (v: number) => `${Math.min(100, (v / scale) * 100)}%`
          return (
            <div key={x.key} className="grid gap-2 rounded-2xl bg-soft p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">{x.label}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${toneCls[pos.tone]}`}>{pos.text}</span>
              </div>
              <div className="relative h-8" aria-hidden="true">
                <div className="absolute inset-x-0 top-3.5 h-1.5 rounded-full bg-line" />
                <div className="anim-w absolute left-0 top-3.5 h-1.5 rounded-full bg-brand-blue" style={{ width: w(x.you) }} />
                <div className="absolute top-1 h-[22px] w-[3px] -translate-x-1/2 rounded bg-navy" style={{ left: w(x.median) }} />
              </div>
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px]">
                <span><b>You: {fmt(x.you, x.kind)}</b></span>
                <span className="text-muted-foreground">Median: <b className="text-foreground">{fmt(x.median, x.kind)}</b> · {x.basis}{x.n ? ` · ${x.n.toLocaleString("en-GB")} rounds` : ""}{SHOW_SOURCES && " · "}<Src href={SOURCES[x.src].url}>{SOURCES[x.src].title.replace(/ \(.*\)$/, "")}</Src></span>
              </div>
            </div>
          )
        })}
        {b.metrics.length === 0 && <p className="text-sm text-muted-foreground">No comparable figures for this choice.</p>}
      </div>

      {(b.nextRound || b.context.length > 0) && (
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          {b.nextRound && (b.nextRound.round || b.nextRound.pre) && (
            <div className="rounded-2xl border border-line px-4 py-3">
              <dt className="text-xs text-muted-foreground">Your next round: median {b.nextRound.label}</dt>
              <dd className="mt-0.5 text-[15px] font-bold">{b.nextRound.round ? money(b.nextRound.round, bsym) : "—"} raised{b.nextRound.pre ? ` on ${money(b.nextRound.pre, bsym)} pre-money` : ""}</dd>
              <dd className="text-xs text-muted-foreground"><Src href={SOURCES[b.nextRound.src].url}>{SOURCES[b.nextRound.src].title}</Src></dd>
            </div>
          )}
          {b.context.map(c => (
            <div key={c.label} className="rounded-2xl border border-line px-4 py-3">
              <dt className="text-xs text-muted-foreground">{c.label}</dt>
              <dd className="mt-0.5 text-[15px] font-bold">{c.value}</dd>
              <dd className="text-xs text-muted-foreground"><Src href={SOURCES[c.src].url}>{SOURCES[c.src].title}</Src></dd>
            </div>
          ))}
        </dl>
      )}
      {b.notes.length > 0 && <ul className="grid gap-1.5 text-[13px] text-muted-foreground">{b.notes.map(n => <li key={n} className="flex gap-2"><span className="mt-[0.5em] size-1.5 shrink-0 rounded-full bg-amber" />{n}</li>)}</ul>}
      <p className="text-xs text-muted-foreground">Medians from priced rounds, not winners only. Above or below the median isn't good or bad on its own: a higher valuation means less dilution now and a higher bar at the next round.</p>
    </div>
  )
}

export function CapTable({ m }: { m: Model }) {
  if (m.raise <= 0) return <div className="rounded-[18px] bg-card lift p-5 text-sm text-muted-foreground sm:p-6">No round, so nothing changes hands. Put in a raise to see the cap table.</div>
  const rows = m.pr.table.filter((t: any) => t.shares > 0.5)
  const gap = m.pre - m.pr.effectivePreMoney
  const facts: [string, string, string?][] = [
    ["Headline valuation", money(m.pre, m.sym)],
    ["What existing shares really get", money(m.pr.effectivePreMoney, m.sym), "After the option pool top-up and any converting notes come out of the founders' side."],
    ["Price per share", isFinite(m.pr.price) && m.pr.price > 0 ? m.sym + m.pr.price.toFixed(4) : "—"],
    ["Burn multiple today", isFinite(m.burnMultiple) ? m.burnMultiple.toFixed(2) + "x" : "—", "Monthly spend ÷ new monthly revenue added. Under 1x is excellent, over 3x is bad (David Sacks)."],
  ]
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead><tr className="text-xs text-muted-foreground"><th className="py-2 text-left font-semibold">Who</th><th className="py-2 text-right font-semibold">Shares</th><th className="py-2 text-right font-semibold">Owns</th><th className="w-28" /></tr></thead>
          <tbody>
            {rows.map((t: any) => (
              <tr key={t.holder} className={`border-t ${t.holder === "Founders" ? "font-bold" : ""}`}>
                <td className="whitespace-nowrap py-2.5">{t.holder === "Unissued option pool" ? "Employee option pool" : t.holder}</td>
                <td className="whitespace-nowrap py-2.5 text-right">{int(t.shares)}</td>
                <td className="whitespace-nowrap py-2.5 text-right">{pct(t.pct)}</td>
                <td className="py-2.5 pl-4"><div className="h-1.5 w-28 overflow-hidden rounded-full bg-soft"><div className="anim-w h-full rounded-full bg-brand-blue" style={{ width: `${t.pct * 100}%` }} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(130px,100%),1fr))] gap-3">
        {facts.map(([k, v, h]) => (
          <div key={k} className="rounded-2xl bg-soft px-4 py-3" title={h}>
            <dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-0.5 text-lg font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      {gap > 1 && <More label={`Why existing shares get ${money(gap, m.sym)} less`}>The option pool{m.inst !== "none" ? ` and the earlier ${m.inst === "asa" ? "ASA" : "SAFE"} come` : " comes"} out of the founders' side, so the shares that existed before the round are really valued at {money(m.pr.effectivePreMoney, m.sym)}, {money(gap, m.sym)} below the headline. Investors know this. Founders often don't. Founders start at {int(10000000)} shares in this model.</More>}
    </div>
  )
}

