// The tool's home screen: what to do next (worked out from the model), the cash line for the next two years, and
// how the company sits against its peers. Every card opens the screen that answers it.
import type { Model } from "@/lib/model"
import { compact } from "@/lib/format"
import { nextSteps } from "@/lib/next-steps"
import { LineChart } from "@/components/LineChart"
import { INDUSTRIES } from "@/lib/benchmarks"
import { SPAIN_SECTOR_INFO, breakEvenAge, spainSectorFor } from "@/lib/spain"
import { useSpainData } from "@/lib/paid"

const TONE = { bad: "bg-bad", warn: "bg-warn", ok: "bg-ok" } as const
const TONE_WORD = { bad: "Urgent", warn: "Worth doing", ok: "On track" } as const

export function Dashboard({ m, industry, go, realCount }: { m: Model; industry: string; go: (tab: string) => void; realCount: number }) {
  const steps = nextSteps(m)
  const months = Math.min(24, m.base.rows.length)
  const cash = [m.cash + m.raise, ...m.base.rows.slice(0, months).map(r => r.cash)]
  const sector = spainSectorFor(industry), S = SPAIN_SECTOR_INFO[sector]
  const spain = useSpainData()
  const be = spain.status === "ready" ? breakEvenAge(spain.data, "raised", sector) : undefined   // undefined: not unlocked
  const indLabel = INDUSTRIES.find(i => i.id === industry)?.label ?? "All industries"

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <section aria-labelledby="steps-h" className="grid gap-3">
        <h3 id="steps-h" className="text-[20px] font-semibold tracking-[-0.02em]">Your next steps</h3>
        <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3 p-0">
          {steps.map((s, i) => (
            <li key={s.title} className="min-w-0">
              <button type="button" onClick={() => go(s.to)} className="rm-tile grid h-full w-full content-start gap-2 rounded-[22px] border border-line bg-card p-5 text-left">
                <span className="flex items-center justify-between gap-2">
                  <span className="grid size-7 place-items-center rounded-full bg-soft font-mono text-[13px] font-semibold">{i + 1}</span>
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground"><span className={`size-2 rounded-full ${TONE[s.tone]}`} />{TONE_WORD[s.tone]}</span>
                </span>
                <b className="text-[17px] font-semibold leading-snug tracking-[-0.01em]">{s.title}</b>
                <span className="text-[14px] leading-relaxed text-muted-foreground">{s.why}</span>
                <span className="mt-auto pt-1 text-[14px] font-semibold text-brand-blue">Open →</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-2">
          <LineChart title={`Cash, next ${months} months`} series={[{ name: "Cash", color: "#2f55f2", values: cash }]} xLabels={cash.map((_, i) => `M${i}`)}
            format={v => (v < 0 ? "−" : "") + compact(Math.abs(v), m.sym)} note={m.alive ? "Revenue covers costs before the cash runs out." : `Base case. Cash runs out in month ${m.runway}.`} />
          <button type="button" onClick={() => go("forecast")} className="justify-self-start rounded-full bg-sky px-4 py-2 text-[14px] font-semibold text-brand-blue">Full forecast with bear and bull cases →</button>
        </div>

        <div className="grid min-w-0 content-start gap-3">
          <button type="button" onClick={() => go("compare")} className="rm-tile grid gap-1.5 rounded-[22px] bg-ok-soft p-5 text-left">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ok">Spain · {S.label}</span>
            <b className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">{be === undefined ? (spain.status === "loading" ? "…" : "Year ? · Pro") : be == null ? "Not within 10 years" : `Year ${be + 1}`}</b>
            <span className="text-[14px] leading-relaxed text-muted-foreground">when most Spanish {S.label.toLowerCase()} companies that raised money reach positive EBITDA ({S.companies.toLocaleString("en-GB")} companies).</span>
          </button>
          <button type="button" onClick={() => go("cases")} className="rm-tile grid gap-1.5 rounded-[22px] border border-line bg-card p-5 text-left">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">Real cases</span>
            <b className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">{realCount} startups</b>
            <span className="text-[14px] leading-relaxed text-muted-foreground">with their published numbers. Load one to see how it raised.</span>
          </button>
          <a href="#data-desk" className="rm-tile grid gap-1.5 rounded-[22px] bg-navy p-5 text-left text-white no-underline">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/90">Data desk</span>
            <b className="text-[19px] font-semibold leading-snug">All the data on {indLabel === "All industries" ? "every industry" : indLabel}</b>
            <span className="text-[14px] text-white/90">Charts and tables, Spain, Europe and the US →</span>
          </a>
        </div>
      </div>
    </div>
  )
}
