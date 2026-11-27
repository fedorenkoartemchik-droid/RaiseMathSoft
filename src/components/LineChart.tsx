// A small, calm line chart for the data desk: 2px lines, ≥8px markers, recessive grid, a legend plus direct labels at
// the line ends, and a crosshair tooltip on hover/touch/keyboard. No animation: numbers never bounce.
// Colours: blue #2f55f2 and orange #e07a2e, validated for colour-blind separation (dataviz validator, ΔE 33 protan);
// orange is under 3:1 on white, so every series is also direct-labelled and the page offers a table view.
import { useEffect, useId, useRef, useState } from "react"

export type Series = { name: string; color: string; values: (number | null)[] }

type Props = {
  title: string
  series: Series[]
  xLabels: string[]
  format: (v: number) => string
  /** y range; include 0 when the measure can be negative so the zero line shows */
  min?: number
  max?: number
  you?: { x: number; y: number; label: string } | null
  note?: string
}

const L = 54, T = 14, B = 30

export function LineChart({ title, series, xLabels, format, min, max, you, note }: Props) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  // draw at the box's real pixel width, so text stays 11–12px on a phone and on a wide screen alike
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(560)
  useEffect(() => {
    const el = box.current; if (!el) return
    const fit = () => setW(Math.max(260, Math.round(el.clientWidth)))
    fit()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect()
  }, [])
  const H = W < 480 ? 210 : 250, R = series.length > 1 ? (W < 480 ? 92 : 100) : 44
  const all = series.flatMap(s => s.values.filter((v): v is number => v != null)).concat(you ? [you.y] : [])
  let lo = min ?? Math.min(0, ...all), hi = max ?? Math.max(...all)
  if (hi === lo) hi = lo + 1
  const pad = (hi - lo) * 0.08
  if (max == null) hi += pad
  if (min == null && lo < 0) lo -= pad
  const n = xLabels.length
  const x = (i: number) => L + (i / Math.max(1, n - 1)) * (W - L - R)
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B)
  // x labels: count back from the last one so the final year is always labelled, and never crowd the first
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L - R) / 56))))
  const showTick = (i: number) => (n - 1 - i) % step === 0 || (i === 0 && (n - 1) % step >= step / 2)
  const ticks = Array.from({ length: 4 }, (_, k) => lo + ((hi - lo) * k) / 3)
  const path = (vals: (number | null)[]) => vals.map((v, i) => v == null ? "" : `${i && vals[i - 1] != null ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")

  const pick = (clientX: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect(), px = ((clientX - r.left) / r.width) * W
    setHover(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))))
  }
  const h = hover

  return (
    <figure className="m-0 grid min-w-0 gap-2.5 rounded-[24px] border border-line bg-card p-4 sm:p-5">
      <figcaption className="text-[16px] font-semibold tracking-[-0.01em]">{title}</figcaption>
      {series.length > 1 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground" aria-hidden="true">
          {series.map(s => <span key={s.name} className="inline-flex items-center gap-1.5"><span className="h-[3px] w-4 rounded-full" style={{ background: s.color }} />{s.name}</span>)}
          {you && <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full border-2 border-navy bg-card" />{you.label}</span>}
        </div>
      )}
      <div ref={box} className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none" role="img" aria-labelledby={`${id}-d`} tabIndex={0}
          onPointerMove={e => pick(e.clientX, e.currentTarget)} onPointerDown={e => pick(e.clientX, e.currentTarget)} onPointerLeave={() => setHover(null)}
          onKeyDown={e => { if (e.key === "ArrowRight") setHover(v => Math.min(n - 1, (v ?? -1) + 1)); if (e.key === "ArrowLeft") setHover(v => Math.max(0, (v ?? n) - 1)); if (e.key === "Escape") setHover(null) }}
          onBlur={() => setHover(null)}>
          <desc id={`${id}-d`}>{title}. {series.map(s => `${s.name}: ${s.values.map((v, i) => `${xLabels[i]} ${v == null ? "no data" : format(v)}`).join(", ")}`).join(". ")}</desc>
          {ticks.map(t => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="hsl(var(--line))" strokeDasharray="2 4" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="hsl(var(--muted-foreground))" className="font-mono">{format(t)}</text></g>)}
          {lo < 0 && hi > 0 && <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="hsl(var(--foreground))" strokeOpacity=".5" />}
          {xLabels.map((l, i) => showTick(i) && <text key={l} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="hsl(var(--muted-foreground))" className="font-mono">{l}</text>)}
          {h != null && <line x1={x(h)} x2={x(h)} y1={T} y2={H - B} stroke="hsl(var(--foreground))" strokeOpacity=".25" />}
          {series.map(s => <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
          {series.map(s => { // direct label at the last point
            const i = s.values.map((v, k) => v == null ? -1 : k).filter(k => k >= 0).pop()
            return i == null ? null : <text key={s.name} x={x(i) + 8} y={y(s.values[i]!) + 4} fontSize={W < 480 ? 11 : 12} fontWeight="600" fill="hsl(var(--foreground))">{s.name}</text>
          })}
          {h != null && series.map(s => s.values[h] == null ? null : <circle key={s.name} cx={x(h)} cy={y(s.values[h]!)} r="4.5" fill={s.color} stroke="hsl(var(--card))" strokeWidth="2" />)}
          {you && <circle cx={x(you.x)} cy={y(you.y)} r="6" fill="hsl(var(--card))" stroke="hsl(var(--navy))" strokeWidth="2.5" />}
        </svg>
        {h != null && (
          <div className="pointer-events-none absolute top-1 z-10 min-w-[150px] rounded-xl border border-line bg-card px-3 py-2 text-[12px] shadow-[0_12px_30px_-16px_hsl(230_34%_11%/.45)]"
            style={{ left: `${(x(h) / W) * 100}%`, transform: `translateX(${h > n / 2 ? "calc(-100% - 10px)" : "10px"})` }}>
            <div className="font-semibold">{xLabels[h]}</div>
            {series.map(s => <div key={s.name} className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="size-2 rounded-full" style={{ background: s.color }} />{s.name}</span><b className="font-mono font-medium">{s.values[h] == null ? "—" : format(s.values[h]!)}</b></div>)}
            {you && you.x === h && <div className="flex justify-between gap-3"><span className="text-muted-foreground">{you.label}</span><b className="font-mono font-medium">{format(you.y)}</b></div>}
          </div>
        )}
      </div>
      {note && <p className="text-[12px] text-muted-foreground">{note}</p>}
    </figure>
  )
}
