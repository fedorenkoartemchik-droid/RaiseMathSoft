import { More } from "@/components/ui/more"
import { useEffect, useRef, useState } from "react"
import { money, compact, pct, fileStem } from "@/lib/format"
import { cutPatch } from "@/lib/model"
import type { Model, Inputs } from "@/lib/model"
import { exportFile, offer } from "@/lib/sheets"
import { Commitments } from "@/components/Commitments"
import { Locked } from "@/components/Upgrade"
import { openUpgrade, usePlan } from "@/lib/paid"

const TONE: Record<string, { bar: string; chip: string }> = {
  violet: { bar: "bg-brand-violet", chip: "bg-sky text-brand-blue" },
  blue: { bar: "bg-brand-blue", chip: "bg-sky text-brand-blue" },
  mint: { bar: "bg-brand-mint", chip: "bg-ok-soft text-ok" },
  bad: { bar: "bg-[hsl(357_75%_60%)]", chip: "bg-bad-soft text-bad" },
}
const LINE = { bear: "hsl(22 90% 55%)", base: "hsl(229 87% 54%)", bull: "hsl(140 55% 42%)" }

const mo = (n: number) => (isFinite(n) ? `month ${n}` : "—")

export function Forecast({ m, apply, bare }: { m: Model; apply: (p: Partial<Inputs>) => void; bare?: boolean }) {
  const sym = m.sym
  const [hover, setHover] = useState<number | null>(null)
  const touched = useRef(false)
  const [xl, setXl] = useState<{ busy: boolean; msg: string }>({ busy: false, msg: "" })
  const plan = usePlan()
  // Free: the base case only. Pro: bear and bull too (the "full scenarios" of the paid plan).
  const KEYS = (plan.features.scenarios ? ["bear", "base", "bull"] : ["base"]) as ("bear" | "base" | "bull")[]
  async function downloadXlsx() {
    if (!plan.features.exports) { openUpgrade("exports"); return }
    setXl({ busy: true, msg: "" })
    try { setXl({ busy: false, msg: await offer(`${fileStem(m.name)}-cash-flow.xlsx`, await exportFile(m)) }) }
    catch (e: any) { setXl({ busy: false, msg: e?.message || "Couldn't build the spreadsheet. Try again." }) }
  }

  // chart frame
  const ends = [
    ...KEYS.map(k => m.sc[k].cashOut + 3),
    m.base.breakeven < m.base.cashOut ? m.base.breakeven + 6 : Infinity,
    m.base.targetHit < m.base.cashOut ? m.base.targetHit + 3 : Infinity,
  ].filter(isFinite) as number[]
  const H = Math.min(48, Math.max(24, ...ends.map(n => Math.ceil(n))))
  const [narrow, setNarrow] = useState(false)
  useEffect(() => { const q = window.matchMedia("(max-width: 640px)"); const on = () => setNarrow(q.matches); on(); q.addEventListener?.("change", on); return () => q.removeEventListener?.("change", on) }, [])
  // on phones the chart is drawn on a narrower canvas, so its labels stay readable instead of shrinking to 8px
  const W = narrow ? 380 : 760, Ht = narrow ? 300 : 280, padL = narrow ? 52 : 64, padR = 12, padT = 16, padB = 34, FS = narrow ? 13 : 11
  // stop each line where the cash runs out (interpolated to zero), so the chart never shows negative cash
  const clip = (rows: any[]) => {
    const out: { month: number; cash: number }[] = []
    let prev = { month: 0, cash: m.cash + m.raise }
    for (const r of rows.slice(0, H)) {
      if (r.cash < 0) { const f = prev.cash / (prev.cash - r.cash); out.push({ month: prev.month + f, cash: 0 }); break }
      out.push(r); prev = r
    }
    return out
  }
  const series = KEYS.map(k => ({ k, rows: clip(m.sc[k].rows) }))
  const all = series.flatMap(s => s.rows.map(r => r.cash)).concat([m.cash + m.raise, 0])
  const maxY = Math.max(...all), minY = 0
  const span = maxY - minY || 1
  const X = (month: number) => padL + (month / H) * (W - padL - padR)
  const Y = (v: number) => padT + (1 - (v - minY) / span) * (Ht - padT - padB)
  const path = (rows: any[]) => [`M${X(0)},${Y(m.cash + m.raise)}`, ...rows.map((r: any) => `L${X(r.month).toFixed(1)},${Y(r.cash).toFixed(1)}`)].join(" ")
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(t => minY + t * span)
  const step = narrow && H > 30 ? 12 : 6
  const xTicks = Array.from({ length: Math.floor(H / step) + 1 }, (_, i) => i * step)
  const h = hover != null ? m.base.rows[hover - 1] : null

  const markers: { at: number; label: string; color: string }[] = []
  if (isFinite(m.raiseBy) && m.raiseBy > 0 && !m.alive) markers.push({ at: m.raiseBy, label: "Start raising", color: "hsl(var(--warn))" })
  if (isFinite(m.base.cashOut) && m.base.cashOut <= H) markers.push({ at: m.base.cashOut - 1, label: "Cash runs out", color: "hsl(var(--bad))" })
  if (isFinite(m.base.breakeven) && m.base.breakeven < m.base.cashOut && m.base.breakeven <= H) markers.push({ at: m.base.breakeven, label: "Break-even", color: "hsl(var(--ok))" })
  if (isFinite(m.base.targetHit) && m.base.targetHit < m.base.cashOut && m.base.targetHit <= H) markers.push({ at: m.base.targetHit, label: `${compact(m.target, sym)} MRR`, color: "hsl(var(--brand-violet))" })

  const stEnd = Math.max(...m.st.map((s: any) => s.to), 1)
  const fx = m.fx

  return (
    <section id="forecast" className={bare ? "scroll-mt-24" : "gutter scroll-mt-6 py-16 md:py-20"}>
      {!bare && <div className="kicker">Forecast</div>}
      <h2 className={bare ? "text-[22px] font-semibold tracking-[-0.025em]" : "mt-2.5 max-w-[24ch] text-[clamp(28px,3.4vw,42px)] font-semibold leading-[1.06] tracking-[-0.035em]"}>The next {H} months of {m.name}'s cash</h2>
      {!bare && <p className="mt-3.5 max-w-[60ch] text-muted-foreground">Costs and revenue are modelled month by month, so growing revenue cuts the burn. Three scenarios show how wrong you can be and still survive.</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={downloadXlsx} disabled={xl.busy} className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-ink-fg disabled:opacity-50">{xl.busy ? "Building…" : plan.features.exports ? "Download cash flow (.xlsx)" : "Download cash flow (.xlsx) · Pro"}</button>
        <span className="text-[13px] text-muted-foreground" role="status">{xl.msg || `${m.base.rows.length} months, three cases, live formulas.`}</span>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* chart */}
        <div className="min-w-0 self-start rounded-[18px] bg-card lift p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold tracking-[-0.02em]">Cash in the bank</h3>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              {KEYS.map(k => (
                <span key={k} className="flex items-center gap-1.5"><i className="h-[3px] w-4 rounded" style={{ background: LINE[k] }} />{m.sc[k].label}</span>
              ))}
            </div>
          </div>
          <div className="mt-3 overflow-x-auto">
            <svg viewBox={`0 0 ${W} ${Ht}`} className="w-full min-w-0 touch-none" role="img" aria-label="Cash forecast by month for three scenarios"
              onMouseLeave={() => { if (!touched.current) setHover(null) }}
              onPointerMove={e => {
                const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
                const px = ((e.clientX - r.left) / r.width) * W
                const month = Math.round(((px - padL) / (W - padL - padR)) * H)
                setHover(month >= 1 && month <= H ? month : null)
              }}
              onPointerDown={e => {
                touched.current = e.pointerType === "touch"
                const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
                const px = ((e.clientX - r.left) / r.width) * W
                const month = Math.round(((px - padL) / (W - padL - padR)) * H)
                setHover(month >= 1 && month <= H ? month : null)
              }}>
              {yTicks.map((v, i) => (
                <g key={i}>
                  <line x1={padL} x2={W - padR} y1={Y(v)} y2={Y(v)} stroke="hsl(var(--line))" strokeDasharray={Math.abs(v) < 1e-9 ? "0" : "3 4"} />
                  <text x={padL - 8} y={Y(v) + 4} textAnchor="end" fontSize={FS} fill="hsl(var(--muted-foreground))">{compact(v, sym)}</text>
                </g>
              ))}
              <line x1={padL} x2={W - padR} y1={Y(0)} y2={Y(0)} stroke="hsl(var(--foreground))" strokeOpacity=".35" />
              {xTicks.map(t => <text key={t} x={X(t)} y={Ht - 12} textAnchor="middle" fontSize={FS} fill="hsl(var(--muted-foreground))">{t === 0 ? "Now" : `M${t}`}</text>)}
              {markers.sort((a, b) => a.at - b.at).map((mk, i) => (
                <g key={mk.label}>
                  <line x1={X(mk.at)} x2={X(mk.at)} y1={padT} y2={Ht - padB} stroke={mk.color} strokeDasharray="4 4" strokeWidth="1.5" />
                  <text x={Math.min(X(mk.at) + 4, W - (narrow ? 110 : 96))} y={padT + 10 + i * 14} fontSize={FS} fontWeight="600" fill={mk.color}>{mk.label}</text>
                </g>
              ))}
              {series.map(s => s.rows.length > 0 && <path key={s.k} d={path(s.rows)} fill="none" stroke={LINE[s.k]} strokeWidth={s.k === "base" ? 3 : 2} strokeOpacity={s.k === "base" ? 1 : 0.85} strokeLinejoin="round" />)}
              {h && h.cash >= 0 && <g>
                <line x1={X(h.month)} x2={X(h.month)} y1={padT} y2={Ht - padB} stroke="hsl(var(--foreground))" strokeOpacity=".2" />
                <circle cx={X(h.month)} cy={Y(h.cash)} r="5" fill={LINE.base} stroke="white" strokeWidth="2" />
              </g>}
            </svg>
          </div>
          <div className="mt-2 min-h-[40px] rounded-xl bg-soft px-3 py-2 text-[13px] text-muted-foreground">
            {h ? <>Month {h.month} (base): revenue <b className="text-foreground">{money(h.mrr, sym)}</b>, costs <b className="text-foreground">{money(h.costs, sym)}</b>, {h.net >= 0 ? "profit" : "burn"} <b className="text-foreground">{money(Math.abs(h.net), sym)}</b>, cash <b className="text-foreground">{money(h.cash, sym)}</b></>
              : m.alive ? <>Hover or tap the chart to see any month. Lowest cash in the base case: <b className="text-foreground">{money(m.base.trough.cash, sym)}</b> in month {m.base.trough.month}.</>
                : <>Hover or tap the chart to see any month. In the base case the cash runs out in <b className="text-foreground">month {m.base.cashOut}</b>.</>}
          </div>
        </div>

        {/* scenario table */}
        <div className="grid min-w-0">
          <div className="flex flex-col rounded-[18px] bg-card lift p-5 sm:p-6">
            <h3 className="text-lg font-semibold tracking-[-0.02em]">{plan.features.scenarios ? "Three ways it could go" : "The base case"}</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-xs text-muted-foreground"><th className="py-1.5 text-left font-semibold"></th><th className="py-1.5 text-right font-semibold">Cash lasts</th><th className="py-1.5 text-right font-semibold">Break-even</th><th className="py-1.5 text-right font-semibold">Milestone</th></tr></thead>
                <tbody>
                  {KEYS.map(k => {
                    const s = m.sc[k]
                    return (
                      <tr key={k} className={`border-t ${k === "base" ? "font-bold" : ""}`}>
                        <td className="py-2.5"><span className="flex items-center gap-2"><i className="size-2.5 rounded-full" style={{ background: LINE[k] }} />{s.label}</span></td>
                        <td className="py-2.5 text-right">{isFinite(s.cashOut) ? `${s.cashOut - 1} mo` : "Never runs out"}</td>
                        <td className="py-2.5 text-right">{isFinite(s.breakeven) && s.breakeven < s.cashOut ? mo(s.breakeven) : (narrow ? "None" : "Not before cash-out")}</td>
                        <td className="py-2.5 text-right">{isFinite(s.targetHit) && s.targetHit < s.cashOut ? mo(s.targetHit) : "Missed"}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {!plan.features.scenarios && <div className="mt-4"><Locked feature="scenarios" title="Bear and bull cases" compact /></div>}
            <More className="mt-4 border-t pt-4">
              <dl className="grid gap-2.5">
                {KEYS.map(k => (
                  <div key={k} className="grid grid-cols-[52px_1fr] gap-2"><dt className="font-semibold" style={{ color: LINE[k] }}>{m.sc[k].label}</dt><dd>{m.sc[k].note}</dd></div>
                ))}
              </dl>
              <p className="mt-2">Milestone = {money(m.target, sym)} monthly revenue. Bear and bull are rule-of-thumb stress tests, not sourced probabilities.</p>
            </More>
          </div>

        </div>
      </div>

      {/* what to change */}
        {fx.needed ? (
          <div className="mt-5 rounded-[18px] bg-warn-soft p-5 sm:p-6">
            <h3 className="text-lg font-semibold tracking-[-0.02em] text-warn">{fx.goal === "milestone" ? "The milestone lands too late. Pick one fix." : "The money runs out before break-even. Pick one fix."}</h3>
            <More className="mt-1">{fx.goal === "milestone" ? `Each is the smallest single change that gets you to ${money(m.target, sym)} MRR before you'd have to start raising.` : "Each is the smallest single change that makes revenue cover costs before the cash runs out."}</More>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {fx.cut != null && fx.cut < 0.9 && <Fix lever="Spend less" text={`Cut costs ${pct(fx.cut, 0)}, to ${money(m.costs * (1 - fx.cut), sym)} a month`} onTry={() => apply(cutPatch(m.inputs, 1 - fx.cut!))} />}
              {m.raiseMore && <Fix lever="Raise more" text={`Raise ${money(m.raiseMore.total - m.raise, sym)} more (${money(m.raiseMore.total, sym)} in total, covering ${m.raiseMore.why})`} onTry={() => apply({ raise: m.raiseMore!.total })} />}
              {fx.faster != null && fx.faster <= 0.2 && <Fix lever="Grow faster" text={`Grow ${pct(fx.faster)} a month instead of ${pct(m.g)}`} onTry={() => apply({ growth: Math.ceil(fx.faster! * 1000) / 10 })} />}
              {fx.faster != null && fx.faster > 0.2 && <Fix lever="Grow faster" text={`It would take ${pct(fx.faster)} a month, which isn't realistic. Change something else.`} />}
              {fx.reachable >= 1000 && m.target > 0 && <Fix lever="Aim lower" text={`Set the milestone at ${money(Math.floor(fx.reachable / 1000) * 1000, sym)} MRR, what you'd have by month ${m.raiseBy}`} onTry={() => apply({ target: Math.floor(fx.reachable / 1000) * 1000 })} />}
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-[18px] bg-ok-soft p-5 sm:p-6">
            <h3 className="text-lg font-semibold tracking-[-0.02em] text-ok">{m.alive ? `Default alive from month ${m.base.breakeven}` : `Milestone lands in month ${m.base.targetHit}, before you need to raise`}</h3>
            <p className="mt-1 text-[13px] text-ok">{m.alive
              ? "On these numbers revenue covers costs before the money runs out (Paul Graham's \"default alive\"). Raise to go faster, not to survive."
              : `You'd start raising by month ${m.raiseBy} with the milestone already in hand.`}
              {plan.features.scenarios && isFinite(m.sc.bear.cashOut) && m.sc.bear.cashOut - 1 < 12 && ` Watch the bear case: cash lasts only ${m.sc.bear.cashOut - 1} months if growth halves.`}</p>
          </div>
        )}

      {/* stages */}
      <details className="group mt-6 rounded-[18px] bg-card lift p-5 sm:p-6">
        <summary className="grid cursor-pointer list-none gap-4 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold tracking-[-0.02em]">Stages ahead (base case)</h3><span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-90">›</span></span>
          <span className="flex h-3 gap-[3px] overflow-hidden rounded-full" aria-hidden="true">
            {m.st.map((s: any) => <span key={s.key} className={`${TONE[s.tone].bar} rounded-full`} style={{ width: `${((Math.min(s.to, 48) - s.from) / stEnd) * 100}%` }} />)}
          </span>
          <span className="flex flex-wrap gap-2">{m.st.map((s: any) => <span key={s.key} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[s.tone].chip}`}>{s.label} · {s.key === "alive" ? `M${Math.round(s.from)}+` : `M${Math.round(s.from)}–${Math.round(s.to)}`}</span>)}</span>
        </summary>
        <div className="mt-5 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          {m.st.map((s: any) => (
            <div key={s.key} className="grid content-start gap-2 rounded-2xl bg-soft p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[s.tone].chip}`}>{s.label}</span>
                <span className="text-xs text-muted-foreground">{s.key === "alive" ? `from month ${Math.round(s.from)}` : `months ${Math.round(s.from)}–${Math.round(s.to)}`}</span>
              </div>
              <p className="text-sm">{s.what}</p>
              <p className="text-[13px] text-muted-foreground"><b className="text-foreground">Do:</b> {s.action}</p>
            </div>
          ))}
        </div>
      </details>

      <Commitments m={m} />
    </section>
  )
}

function Fix({ lever, text, onTry }: { lever: string; text: string; onTry?: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4">
      <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{lever}</span>
      <span className="text-[15px] font-semibold leading-snug text-foreground">{text}</span>
      {onTry && <button type="button" onClick={onTry} className="mt-auto self-start rounded-full bg-ink px-4 py-2 text-xs font-semibold text-ink-fg">Apply this fix</button>}
    </div>
  )
}
