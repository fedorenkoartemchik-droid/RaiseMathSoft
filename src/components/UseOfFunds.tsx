import { useEffect, useRef, useState } from "react"
import { money, pct } from "@/lib/format"
import type { Inputs, Model } from "@/lib/model"
import { CATS, newId, seedItems, active, type Item, type Cat } from "@/lib/funds"
import { Slider } from "@/components/ui/slider"

const withCommas = (d: string) => (d === "" ? "" : Number(d).toLocaleString("en-GB"))

/** Small whole-number input with thousands separators, for table rows. */
function Num({ value, onChange, label, width = "w-full", suffix }: { value: number; onChange: (v: number) => void; label: string; width?: string; suffix?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [t, setT] = useState(withCommas(String(Math.round(value))))
  useEffect(() => { if ((Number(t.replace(/\D/g, "")) || 0) !== value) setT(withCommas(String(Math.round(value)))) /* eslint-disable-next-line */ }, [value])
  return (
    <span className={`flex min-h-[40px] items-center rounded-lg border border-line bg-soft px-2.5 focus-within:border-brand-blue focus-within:bg-card ${width}`}>
      <input ref={ref} aria-label={label} inputMode="numeric" value={t}
        onChange={e => {
          const raw = e.target.value, caret = e.target.selectionStart ?? raw.length
          const before = raw.slice(0, caret).replace(/\D/g, "").length
          const d = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9), next = withCommas(d)
          setT(next); onChange(d === "" ? 0 : Number(d))
          requestAnimationFrame(() => { const el = ref.current; if (!el) return; let seen = 0, p = 0; while (p < next.length && seen < before) { if (/\d/.test(next[p])) seen++; p++ } el.setSelectionRange(p, p) })
        }}
        className="w-full min-w-0 bg-transparent py-1.5 font-mono text-[14px] tabular-nums outline-none" />
      {suffix && <span className="pl-1 text-xs text-muted-foreground">{suffix}</span>}
    </span>
  )
}

export function UseOfFunds({ m, x, set, isReal, bare }: { m: Model; x: Inputs; set: <K extends keyof Inputs>(k: K) => (v: Inputs[K]) => void; isReal: boolean; bare?: boolean }) {
  const s = m.sym, f = m.funds, on = f.mode === "plan"
  const items = x.items
  const put = (next: Item[]) => set("items")(next)
  const edit = (id: string, p: Partial<Item>) => put(items.map(i => i.id === id ? { ...i, ...p } : i))
  const start = () => { if (!items.length) set("items")(seedItems(Math.max(0, x.costs), x.costGrowth, isReal || m.name !== "BLCKOUT")); set("usePlan")(true) }
  const month = (n: number) => m.plan.costAt ? m.plan.costAt(n - 1) : 0
  const totalRaise = Math.max(0, m.raise)

  return (
    <section id="funds" className={bare ? "scroll-mt-24" : "gutter scroll-mt-6 py-16 md:py-20"}>
      {!bare && <div className="kicker">Use of funds</div>}
      <h2 className={bare ? "text-[22px] font-semibold tracking-[-0.025em]" : "mt-2.5 max-w-[24ch] text-[clamp(28px,3.4vw,42px)] font-semibold leading-[1.06] tracking-[-0.035em]"}>{totalRaise > 0 ? `Where ${money(totalRaise, s)} goes` : "Where the money goes"}</h2>
      {!bare && <p className="mt-3.5 max-w-[60ch] text-muted-foreground">Investors judge a raise by what it buys. List what you'll spend each month and from when; the forecast, runway and split above all run on this plan, so the slide can't promise more than the money covers.</p>}

      <div className="mt-9 grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* editor */}
        <div className="min-w-0 rounded-[18px] bg-card lift p-5 sm:p-6">
          {!on ? (
            <div className="grid gap-5">
              <div>
                <h3 className="text-lg font-semibold tracking-[-0.02em]">Quick split</h3>
                <p className="mt-1 text-[13px] text-muted-foreground">A rough percentage split. Fine for a first look; investors will ask for the lines behind it.</p>
              </div>
              <Split label="Product & engineering" v={x.s1} amt={money(totalRaise * f.rows[0].pct / 100, s)} color="bg-brand-violet" onChange={v => { set("s1")(v); if (v + x.s2 > 100) set("s2")(100 - v) }} />
              <Split label="Sales & marketing" v={Math.min(x.s2, 100 - x.s1)} amt={money(totalRaise * f.rows[1].pct / 100, s)} color="bg-brand-mint" onChange={v => set("s2")(Math.min(v, 100 - x.s1))} />
              <div className="flex justify-between text-[13px]"><span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-muted-foreground" />Operations & buffer (the rest)</span><span className="text-muted-foreground">{f.rows[2].pct}% · {money(f.rows[2].amt, s)}</span></div>
              <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-sky/60 p-4">
                <p className="min-w-0 flex-1 text-[13px]"><b>Plan it line by line instead.</b> Hires, marketing and tools with a start month each. The forecast then runs on your plan rather than a flat {x.costGrowth}% cost growth.</p>
                <button type="button" onClick={start} className="rounded-full bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Build the plan</button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-semibold tracking-[-0.02em]">Spend plan</h3>
                <button type="button" onClick={() => set("usePlan")(false)} className="text-[13px] font-semibold text-muted-foreground underline underline-offset-2">Back to quick split</button>
              </div>
              <div className="grid gap-2 rounded-2xl bg-soft p-3 sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <div className="text-[14px] font-semibold">Today's spend</div>
                  <div className="text-[12px] text-muted-foreground">What you already pay each month: founders, tools, hosting. Same as "Monthly costs today".</div>
                </div>
                <Num label="Today's monthly spend" value={x.costs} onChange={v => set("costs")(v)} width="sm:w-[140px]" suffix={`${s.trim()}/mo`} />
              </div>
              <div className="hidden grid-cols-[minmax(0,1fr)_130px_120px_64px_64px_32px] gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground md:grid">
                <span>Line</span><span>Type</span><span>Per month</span><span>From</span><span>To</span><span />
              </div>
              <ul className="grid gap-2">
                {items.map(i => (
                  <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 rounded-2xl border border-line p-3 md:grid-cols-[minmax(0,1fr)_118px_104px_56px_56px_28px] md:items-center md:border-0 md:p-1">
                    <input aria-label="What it is" value={i.what} onChange={e => edit(i.id, { what: e.target.value.slice(0, 60) })}
                      className="col-span-2 min-h-[40px] min-w-0 rounded-lg border border-line bg-soft px-2.5 text-[14px] outline-none focus:border-brand-blue focus:bg-card md:col-span-1" title={i.what} />
                    <select aria-label="Type" value={i.cat} onChange={e => edit(i.id, { cat: e.target.value as Cat })}
                      className="min-h-[40px] min-w-0 rounded-lg border border-line bg-soft px-2 text-[13px] font-semibold outline-none focus:border-brand-blue">
                      {CATS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                    <span className="col-span-2 md:col-span-1"><Num label={`${i.what}: per month`} value={i.monthly} onChange={v => edit(i.id, { monthly: v })} /></span>
                    <label className="flex min-w-0 items-center gap-1.5 md:block"><span className="whitespace-nowrap text-[12px] text-muted-foreground md:sr-only">From</span><Num label={`${i.what}: from month`} value={i.from} onChange={v => edit(i.id, { from: Math.max(1, Math.min(48, v)) })} /></label>
                    <label className="col-span-2 flex min-w-0 items-center gap-1.5 md:col-span-1 md:block"><span className="whitespace-nowrap text-[12px] text-muted-foreground md:sr-only">To</span><Num label={`${i.what}: to month, 0 for no end`} value={i.to} onChange={v => edit(i.id, { to: Math.max(0, Math.min(48, v)) })} /></label>
                    <button type="button" aria-label={`Remove ${i.what}`} onClick={() => put(items.filter(j => j.id !== i.id))}
                      className="order-none col-start-3 row-start-1 self-center justify-self-end rounded-full px-2 py-1 text-[13px] font-semibold text-bad md:col-start-auto md:row-start-auto md:justify-self-center">✕</button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => put([...items, { id: newId(), what: "New line", cat: "team", monthly: 1000, from: 1, to: 0 }])}
                  className="rounded-full border border-input bg-card px-4 py-2 text-sm font-semibold">+ Add a line</button>
                <span className="text-[12px] text-muted-foreground">"To" 0 means it runs until the end. Months count from the round closing.</span>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-soft p-3 text-center">
                {[1, 12, 24].map(n => <div key={n}><div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Month {n}</div><div className="font-mono text-[15px] font-medium">{money(month(n), s)}</div><div className="text-[11px] text-muted-foreground">{items.filter(i => active(i, n)).length} line{items.filter(i => active(i, n)).length === 1 ? "" : "s"} running</div></div>)}
              </div>
            </div>
          )}
        </div>

        {/* result */}
        <div className="grid min-w-0 gap-4">
          <div className="rounded-[18px] bg-card lift p-5 sm:p-6">
            <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{totalRaise > 0 ? `${money(totalRaise, s)}, split` : "No raise entered"}</div>
            {totalRaise > 0 && <>
              <div className="mt-3 flex h-3 gap-[3px] overflow-hidden rounded-full">
                {f.rows.filter(r => r.pct > 0).map(r => <span key={r.key} className="anim-w rounded-full" style={{ width: `${r.pct}%`, background: r.color }} />)}
              </div>
              <ul className="mt-4 grid gap-2 text-[14px]">
                {f.rows.filter(r => r.pct > 0 || (r.spend ?? 0) > 0).map(r => (
                  <li key={r.key} className="flex items-baseline justify-between gap-3">
                    <span className="flex items-center gap-2"><i className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} />{r.label}</span>
                    <span className="whitespace-nowrap font-mono text-[13px]"><b className="font-medium">{r.pct}%</b> <span className="text-muted-foreground">· {money(r.amt, s)}</span></span>
                  </li>
                ))}
              </ul>
            </>}
          </div>
          {on && f.months != null && (
            <div className={`rounded-[18px] p-5 sm:p-6 ${f.short ? "bg-bad-soft" : "bg-ok-soft"}`}>
              <div className={`text-lg font-semibold leading-tight tracking-[-0.02em] ${f.short ? "text-bad" : "text-ok"}`}>
                {f.short ? `The plan needs ${money(f.short, s)} more than you're raising.` : totalRaise > 0 ? `The raise covers the plan${f.buffer ? `, with ${money(f.buffer, s)} to spare` : ""}.` : "Today's cash covers the plan."}
              </div>
              <ol className="mt-3 grid gap-1.5 text-[13px]">
                <li className="flex justify-between gap-3"><span>Spend over {f.months} months ({f.why})</span><b className="font-mono font-medium">{money(f.totalSpend ?? 0, s)}</b></li>
                <li className="flex justify-between gap-3"><span>Less what revenue brings in after cost of sales</span><b className="whitespace-nowrap font-mono font-medium">−{money(f.grossProfit ?? 0, s)}</b></li>
                <li className="flex justify-between gap-3"><span>Less cash in the bank today</span><b className="whitespace-nowrap font-mono font-medium">−{money(Math.max(0, x.cash), s)}</b></li>
                <li className="flex justify-between gap-3 border-t border-current/20 pt-1.5 font-semibold"><span>The raise has to cover at least</span><b className="font-mono">{money(f.need ?? 0, s)}</b></li>
              </ol>
              {f.short ? (
                <button type="button" onClick={() => set("raise")(Math.ceil((f.need ?? 0) * 1.2 / 10000) * 10000)} className="mt-3 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-ink-fg">
                  Raise {money(Math.ceil((f.need ?? 0) * 1.2 / 10000) * 10000, s)} (plan + 20% buffer)
                </button>
              ) : null}
              <p className="mt-3 text-xs text-muted-foreground">Revenue nets off the lowest cash point, month by month, so a plan that front-loads hiring needs more than one that spreads it. {pct(f.totalSpend ? (f.fromRaise ?? 0) / (f.totalSpend) : 0, 0)} of the spend is paid from the raise.</p>
            </div>
          )}
          {!on && <p className="px-1 text-[13px] text-muted-foreground">The quick split isn't graded: there's no solid public benchmark for it. The line-by-line plan is checked against the forecast.</p>}
        </div>
      </div>
    </section>
  )
}

function Split({ label, v, amt, onChange, color }: { label: string; v: number; amt: string; onChange: (v: number) => void; color: string }) {
  return (
    <div className="grid gap-2">
      <div className="flex justify-between text-[13px]"><span className="flex items-center gap-2"><i className={`size-2.5 rounded-full ${color}`} />{label}</span><span className="text-muted-foreground">{v}% · {amt}</span></div>
      <Slider value={[v]} min={0} max={100} step={5} onValueChange={([n]) => onChange(n)} aria-label={label} />
    </div>
  )
}
