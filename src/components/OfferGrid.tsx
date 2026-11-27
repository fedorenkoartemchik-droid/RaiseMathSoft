// "Everything you need to raise": the whole offer in the second screen, as Stripe, Ramp and Brex do — one big lead
// tile (the cash forecast, from the live model) and five smaller ones, each opening its tool. Bob is a bar under the
// grid, not a tile: he works across all of them. Numbers in the tiles come from the model; only the chrome moves.
import type { Model } from "@/lib/model"
import { compact, pct } from "@/lib/format"
import { BobMark } from "@/components/BobMark"
import { SPAIN_META } from "@/lib/spain"

type Go = (target: string) => void

export function OfferGrid({ m, go }: { m: Model; go: Go }) {
  const s = m.sym
  // the lead tile's bars: cash at the start of each quarter, from the base forecast
  const start = m.cash + m.raise
  const bars = [0, 3, 6, 9, 12, 15, 18, 21].map(mo => mo === 0 ? start : m.base.rows[mo - 1]?.cash ?? 0)
  const top = Math.max(start, ...bars, 1)
  const runway = m.alive ? "never runs out" : isFinite(m.runway) ? `${m.runway} months of runway` : "beyond the forecast"
  // each tile is a question investors ask; the small label is the tool that answers it
  const tiles: { job: string; title: string; body: string; stat: string; to: string; tone: string }[] = [
    { job: "Use of funds", title: "What does the raise buy?", body: "Every cent of the round, line by line, checked against the plan.", stat: m.funds.mode === "plan" ? (m.funds.short ? `${compact(m.funds.short, s)} short` : "plan covered") : `${m.funds.rows.length} buckets`, to: "funds", tone: "bg-card" },
    { job: "Round & cap table", title: "What are you giving away?", body: "Dilution, the cap table after the round, and who could lead it.", stat: `founders keep ${pct(m.pr.founderPct)}`, to: "round", tone: "bg-card" },
    { job: "ENISA loan", title: "Could you raise less equity?", body: "A Spanish public loan next to the round, with no shares given.", stat: "€25k–€1.5M", to: "round", tone: "bg-[hsl(247_79%_70%/.12)]" },
    { job: "Benchmarks", title: "How do you compare?", body: "Spanish companies of your sector and age, plus EU and US rounds.", stat: `${SPAIN_META.companies.toLocaleString("en-GB")} companies`, to: "compare", tone: "bg-ok-soft" },
    { job: "One-pager", title: "Can I see it on one page?", body: "The page an investor reads in two minutes, and the Excel behind it.", stat: "page · .xlsx", to: "pitch", tone: "bg-card" },
  ]

  return (
    <section id="offer" className="gutter scroll-mt-24 py-16 md:py-20" aria-labelledby="offer-title">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="offer-title" className="max-w-[18ch] font-serif text-[clamp(36px,4.6vw,58px)] font-normal leading-none tracking-[-0.02em]">The questions investors ask, answered first</h2>
        <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-muted-foreground">Plan · Raise · Compare</span>
      </div>

      <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(270px,100%),1fr))] gap-3.5 lg:grid-cols-3">
        <button type="button" onClick={() => go("forecast")} className="rm-tile grid min-h-[230px] min-w-0 content-start gap-2.5 rounded-[28px] bg-brand-blue p-6 text-left text-white sm:col-span-2 lg:row-span-2 lg:p-8">
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/90">Cash forecast</span>
          <b className="max-w-[16ch] text-[clamp(28px,3vw,40px)] font-semibold leading-tight tracking-[-0.03em]">How long does the money last?</b>
          <span className="max-w-[44ch] text-[15px] leading-relaxed text-white/90 lg:text-[17px]">Month by month, and when to start the next round. {m.name}: <b className="text-white">{runway}</b>.</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/90">Cash at the start of each quarter · orange = run out</span>
          <span className="mt-auto flex h-16 items-end gap-2 pt-4 lg:h-36" aria-hidden="true">
            {bars.map((v, i) => <span key={i} className={`w-[22px] rounded-lg lg:w-[34px] ${v > 0 ? "bg-white/85" : "bg-[hsl(22_100%_77%)]"}`} style={{ height: `${Math.max(14, (Math.max(0, v) / top) * 100)}%` }} />)}
          </span>
        </button>
        {tiles.map(t => (
          <button key={t.title} type="button" onClick={() => go(t.to)} className={`rm-tile grid min-h-[230px] min-w-0 content-start gap-2 rounded-[28px] border border-line p-6 text-left ${t.tone}`}>
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{t.job}</span>
            <b className="text-[21px] font-semibold tracking-[-0.02em]">{t.title}</b>
            <span className="text-[15px] leading-relaxed text-muted-foreground">{t.body}</span>
            <span className="mt-auto justify-self-start rounded-full border border-line bg-card px-3 py-1.5 font-mono text-[12px]">{t.stat}</span>
          </button>
        ))}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[28px] bg-navy px-5 py-4 text-white">
        <BobMark size={40} />
        <span className="min-w-0 flex-1 basis-[280px] text-[16px] leading-relaxed"><b>Bob works across all of it.</b> Ask anything about your numbers; he checks the maths before he answers.</span>
        <a href="#bob" className="rm-cta rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold text-navy no-underline">Ask Bob</a>
      </div>

      <div className="mt-10 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t border-line pt-5">
        <span className="font-serif text-[24px]">Every number is sourced</span>
        <span className="flex flex-wrap gap-x-7 gap-y-2 font-mono text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
          <span>SABI · {SPAIN_META.companies.toLocaleString("en-GB")} Spanish companies</span><span>PitchBook</span><span>Carta</span><span>ENISA</span><span>54 real cases</span>
        </span>
      </div>
    </section>
  )
}
