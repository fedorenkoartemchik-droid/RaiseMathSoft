// "How do you compare in Spain?" Reads the founder's revenue and EBITDA run-rate from the model and places them among
// Spanish companies of the same sector and age (SABI aggregates, src/lib/spain.ts). The sector follows the industry
// picked on the Compare tab; a toggle widens it to all tech, and a strip compares break-even across sectors.
import { useState } from "react"
import type { Model } from "@/lib/model"
import { convert } from "@/lib/benchmarks"
import { compact, pct } from "@/lib/format"
import { SPAIN_META, breakEvenAge, percentile, spainPeers, spainSectorFor, type SpainCohort, type SpainData, type SpainSectorId } from "@/lib/spain"
import { useSpainData } from "@/lib/paid"
import { Locked } from "@/components/Upgrade"

/** €-108k reads badly: put the minus before the symbol. */
const eur = (v: number) => (v < 0 ? "−" : "") + compact(Math.abs(v), "€")

const place = (p: number) => p >= 0.75 ? { text: "Top quarter", tone: "bg-ok-soft text-ok" } : p >= 0.5 ? { text: "Above the median", tone: "bg-sky text-brand-blue" }
  : p >= 0.25 ? { text: "Below the median", tone: "bg-card text-foreground" } : { text: "Bottom quarter", tone: "bg-peach text-[hsl(22_80%_30%)]" }

const SECTOR_ORDER: SpainSectorId[] = ["software", "itservices", "platforms", "biotech", "engineering", "all"]
const yearOf = (age: number | null) => (age == null ? "not within 10 years" : `year ${age + 1}`)

/** The Spain comparison, for Pro users (the rows come from GET /api/benchmarks); a lock card for everyone else. */
export function SpainCard({ m, industry }: { m: Model; industry: string }) {
  const d = useSpainData()
  if (d.status === "ready") return <SpainCompare m={m} industry={industry} data={d.data} />
  if (d.status === "loading") return <div className="h-[220px] animate-pulse rounded-[18px] bg-card lift" aria-busy="true" aria-label="Loading the Spanish benchmarks" />
  if (d.status === "error") return <div className="rounded-[18px] bg-card lift p-5 text-[14px] text-muted-foreground" role="status">{d.error ?? "Couldn't load the Spanish benchmarks."} Reload to try again.</div>
  return <Locked feature="benchmarks" title={`How you compare with ${SPAIN_META.companies.toLocaleString("en-GB")} Spanish tech companies`} body="Your revenue and EBITDA placed among Spanish companies of your sector and age, from their filed accounts, and when most of them break even." />
}

function SpainCompare({ m, industry, data }: { m: Model; industry: string; data: SpainData }) {
  const [age, setAge] = useState(1)
  const [cohort, setCohort] = useState<SpainCohort>(m.raise > 0 ? "raised" : "bootstrapped")
  const [wide, setWide] = useState(false)
  const own = spainSectorFor(industry)
  const sector: SpainSectorId = wide ? "all" : own
  const S = data[sector]
  const peers = spainPeers(data, cohort, age, sector)
  // today's run-rate from the first forecast month, so the spend plan and cost growth are already in it
  const r0 = m.base.rows[0]
  const toEur = (v: number) => convert(v, m.ccy, "EUR")
  const revenue = r0 ? toEur(r0.mrr * 12) : null
  const ebitda = r0 ? toEur(r0.net * 12) : null
  const noFx = revenue == null || ebitda == null
  const ages = Array.from({ length: 10 }, (_, i) => i)
  const who = sector === "all" ? "Spanish tech companies" : `Spanish ${S.label.toLowerCase()} companies`

  const rows: { label: string; you: number | null; q?: number[]; note: string }[] = [
    { label: "Yearly revenue (your MRR × 12)", you: revenue, q: peers.revenue, note: peers.revenue ? `${peers.nRev} companies` : "not enough companies at this age to compare revenue" },
    { label: "Yearly EBITDA (gross profit − costs)", you: ebitda, q: peers.ebitda, note: `${peers.n.toLocaleString("en-GB")} companies` },
  ]

  return (
    <div className="grid gap-4 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] font-medium text-muted-foreground">How do you compare in Spain?</div>
          <div className="mt-0.5 text-[clamp(19px,2.2vw,23px)] font-semibold leading-tight tracking-[-0.025em]">Against {who} in their year {age + 1}</div>
          <div className="mt-1 text-[12px] text-muted-foreground">{S.cnae} · {S.companies.toLocaleString("en-GB")} companies, {S.raisedCompanies.toLocaleString("en-GB")} raised money</div>
        </div>
        <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold">Spain · SABI</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="sp-age">Company age</label>
        <select id="sp-age" value={age} onChange={e => setAge(Number(e.target.value))}
          className="h-10 min-w-0 rounded-full border border-transparent bg-soft px-4 text-sm font-semibold outline-none focus:border-brand-blue">
          {ages.map(a => <option key={a} value={a}>{a === 0 ? "Founded this year" : `${a} year${a > 1 ? "s" : ""} old`}</option>)}
        </select>
        <div className="inline-flex rounded-full bg-soft p-1" role="group" aria-label="Which companies">
          {([["raised", "Raised money"], ["bootstrapped", "Bootstrapped"]] as [SpainCohort, string][]).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={cohort === k} onClick={() => setCohort(k)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${cohort === k ? "bg-ink text-ink-fg" : "text-muted-foreground"}`}>{l}</button>
          ))}
        </div>
        {own !== "all" && (
          <div className="inline-flex rounded-full bg-soft p-1" role="group" aria-label="Sector">
            {([[false, data[own].label], [true, "All tech"]] as [boolean, string][]).map(([k, l]) => (
              <button key={l} type="button" aria-pressed={wide === k} onClick={() => setWide(k)}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${wide === k ? "bg-ink text-ink-fg" : "text-muted-foreground"}`}>{l}</button>
            ))}
          </div>
        )}
      </div>
      {peers.fallback && <p className="-mt-1 text-[12px] text-muted-foreground">Fewer than 25 {S.label.toLowerCase()} companies at this age, so these figures are for all tech.</p>}

      {noFx ? <p className="text-sm text-muted-foreground">There's no ECB rate for {m.ccy}, so your amounts can't be compared with euro figures.</p> : (
        <div className="grid gap-3">
          {rows.map(r => {
            if (!r.q || r.you == null) return (
              <div key={r.label} className="rounded-2xl bg-soft p-4 text-sm"><b>{r.label}</b><span className="text-muted-foreground"> · {r.note}</span></div>
            )
            const p = percentile(r.you, r.q), pl = place(p)
            const lo = Math.min(r.q[0], r.you), hi = Math.max(r.q[4], r.you), span = hi - lo || 1
            const at = (v: number) => `${((v - lo) / span) * 100}%`
            return (
              <div key={r.label} className="grid gap-2 rounded-2xl bg-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{r.label}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${pl.tone}`}>{pl.text}</span>
                </div>
                {/* the bar is the middle half of peers (p25–p75); the tick is the median; the dot is you */}
                <div className="relative h-8" aria-hidden="true">
                  <div className="absolute inset-x-0 top-3.5 h-1.5 rounded-full bg-line" />
                  <div className="absolute top-3.5 h-1.5 rounded-full bg-[hsl(var(--sky))]" style={{ left: at(r.q[1]), width: `calc(${at(r.q[3])} - ${at(r.q[1])})` }} />
                  <div className="absolute top-1 h-[22px] w-[3px] -translate-x-1/2 rounded bg-navy" style={{ left: at(r.q[2]) }} />
                  <div className="absolute top-2 size-4 -translate-x-1/2 rounded-full border-2 border-card bg-brand-blue" style={{ left: at(r.you) }} />
                </div>
                <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px]">
                  <span><b>You: {eur(r.you)}</b></span>
                  <span className="text-muted-foreground">Median <b className="text-foreground">{eur(r.q[2])}</b> · middle half {eur(r.q[1])} to {eur(r.q[3])} · {r.note}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-3">
        <div className="rounded-2xl border border-line px-4 py-3">
          <dt className="text-xs text-muted-foreground">Profitable (EBITDA above zero) at this age</dt>
          <dd className="mt-0.5 text-[15px] font-bold">{pct(peers.profitable, 0)} of them</dd>
        </div>
        <div className="rounded-2xl border border-line px-4 py-3">
          <dt className="text-xs text-muted-foreground">Most of them break even by</dt>
          <dd className="mt-0.5 text-[15px] font-bold">{breakEvenAge(data, cohort, sector) === 0 ? "their first year" : yearOf(breakEvenAge(data, cohort, sector))}</dd>
        </div>
        <div className="rounded-2xl border border-line px-4 py-3">
          <dt className="text-xs text-muted-foreground">Typical team at this age</dt>
          <dd className="mt-0.5 text-[15px] font-bold">{peers.staff ?? "—"} people</dd>
        </div>
        {cohort === "raised" && (
          <div className="rounded-2xl border border-line px-4 py-3">
            <dt className="text-xs text-muted-foreground">Money raised (median)</dt>
            <dd className="mt-0.5 text-[15px] font-bold">{compact(S.raisedMedian ?? SPAIN_META.raisedMedian, "€")}</dd>
          </div>
        )}
      </dl>

      {/* the industry comparison in one glance: when companies that raised money break even, sector by sector */}
      <div className="grid gap-2">
        <div className="text-[13px] font-semibold">Spanish companies that raised money, by sector</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-[13px]">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1.5 font-medium">Sector</th><th className="py-1.5 text-right font-medium">Raised (median)</th><th className="py-1.5 text-right font-medium">Profitable in year 4</th><th className="py-1.5 text-right font-medium">Most break even by</th></tr></thead>
            <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:py-2">
              {SECTOR_ORDER.map(k => {
                const s = data[k], y4 = s.raised.find(r => r.age === 3)
                return (
                  <tr key={k} className={k === sector ? "font-semibold text-brand-blue" : ""}>
                    <td>{s.label}{k === own && k !== "all" ? " (you)" : ""}</td>
                    <td className="text-right font-mono">{s.raisedMedian ? compact(s.raisedMedian, "€") : "—"}</td>
                    <td className="text-right font-mono">{y4 ? pct(y4.profitable, 0) : "—"}</td>
                    <td className="text-right">{yearOf(breakEvenAge(data, "raised", k))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {SPAIN_META.companies.toLocaleString("en-GB")} active Spanish software, IT, platform and R&amp;D companies founded since 2015 with at least €50k revenue ({SPAIN_META.source}).
        "Raised money" means at least €250k of new equity in the last five filed years. Fintech, AI, edtech and healthtech startups usually file as software (CNAE 6201); marketplaces and e-commerce sites as online platforms.
        Companies that closed are missing, so the real odds are harsher. Your figures are today's run-rate{m.ccy !== "EUR" ? `, converted to euros at the ECB rate` : ""}; theirs are filed yearly accounts.
      </p>
    </div>
  )
}
