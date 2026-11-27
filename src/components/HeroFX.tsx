import { useEffect, useRef, useState } from "react"
import { money, compact, pct } from "@/lib/format"
import type { Model } from "@/lib/model"
import { BobMark } from "@/components/BobMark"
import { startFree } from "@/components/Home"

/* Animated count-up for a number. Respects reduced motion. */
function useCount(target: number, ms = 900) {
  const [v, setV] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    if (!isFinite(target)) { setV(target); return }
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (reduce) { setV(target); from.current = target; return }
    const a = isFinite(from.current) ? from.current : 0, t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3)
      setV(a + (target - a) * e)
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

/* Stripe-style moving gradient mesh on a canvas.
   Kept cheap on purpose (it sits under blurred glass cards, so every repaint also re-blurs them):
   - drawn at 1/MESH_SCALE resolution and stretched by CSS; soft gradients look the same,
   - at most MESH_FPS frames a second,
   - paused while the hero is off screen or the tab is hidden,
   - drawn once and left still on phones/touch screens and for reduced motion. */
const MESH_SCALE = 6
const MESH_FPS = 24
const BLOBS = [
  { h: 229, s: 92, l: 62, x: 0.78, y: 0.25, r: 0.55, dx: 0.00011, dy: 0.00008 },
  { h: 226, s: 95, l: 74, x: 0.95, y: 0.7, r: 0.5, dx: -0.00009, dy: 0.0001 },
  { h: 140, s: 59, l: 62, x: 0.55, y: 0.95, r: 0.35, dx: 0.0001, dy: -0.00007 },
]

function Mesh() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext("2d", { alpha: true })!
    const still = !!(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768)
    let w = 0, h = 0, raf = 0, last = -Infinity, visible = true
    const t0 = performance.now()

    const paint = (t: number) => {
      if (!w || !h) return
      ctx.clearRect(0, 0, w, h)
      const dt = t - t0
      for (const b of BLOBS) {
        const x = (b.x + Math.sin(dt * b.dx * 6) * 0.08) * w, y = (b.y + Math.cos(dt * b.dy * 6) * 0.08) * h
        const r = b.r * Math.max(w, h)
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, `hsla(${b.h},${b.s}%,${b.l}%,0.55)`)
        g.addColorStop(1, `hsla(${b.h},${b.s}%,${b.l}%,0)`)
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
      }
    }
    const loop = (t: number) => {
      raf = 0
      if (!visible || document.hidden) return
      if (t - last >= 1000 / MESH_FPS) { last = t; paint(t) }
      raf = requestAnimationFrame(loop)
    }
    const start = () => { if (!still && !raf && visible && !document.hidden) raf = requestAnimationFrame(loop) }

    // size from a ResizeObserver, never read inside the frame loop (that forces a layout every frame)
    const ro = new ResizeObserver(([e]) => {
      w = Math.max(1, Math.round(e.contentRect.width / MESH_SCALE)); h = Math.max(1, Math.round(e.contentRect.height / MESH_SCALE))
      c.width = w; c.height = h
      paint(performance.now())
    })
    ro.observe(c)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else if (raf) { cancelAnimationFrame(raf); raf = 0 } })
    io.observe(c)
    const onVis = () => { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0 } else start() }
    document.addEventListener("visibilitychange", onVis)
    start()
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", onVis) }
  }, [])
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}

export function HeroFX({ m, onSample }: { m: Model; onSample: () => void }) {
  const s = m.sym
  const stageRef = useRef<HTMLDivElement>(null)
  const tiltRaf = useRef(0)
  const raise = useCount(m.raise)
  const keep = useCount(isFinite(m.pr.founderPct) ? m.pr.founderPct * 100 : 0)
  const runway = isFinite(m.runway) ? m.runway : 0
  const be = isFinite(m.base.breakeven) ? m.base.breakeven : 0

  // mini cash chart from the base forecast (clipped at zero)
  const rows = m.base.rows.slice(0, 36)
  const pts: [number, number][] = [[0, m.cash + m.raise]]
  for (const r of rows) { if (r.cash < 0) break; pts.push([r.month, r.cash]) }
  const maxY = Math.max(...pts.map(p => p[1]), 1)
  const W = 300, H = 110
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${(x / 36) * W},${H - (y / maxY) * (H - 8) - 4}`).join(" ")
  const area = `${d} L${(pts[pts.length - 1][0] / 36) * W},${H} L0,${H} Z`
  const key = `${Math.round(m.raise)}-${Math.round(m.costs)}-${m.growth}-${m.revStart}`

  // The parallax tilt writes two CSS variables on the stage, once per frame at most. It used to be React state,
  // which re-rendered the whole hero (chart path included) on every mouse move.
  const setTilt = (x: number, y: number) => {
    const el = stageRef.current; if (!el) return
    cancelAnimationFrame(tiltRaf.current)
    tiltRaf.current = requestAnimationFrame(() => { el.style.setProperty("--tx", x.toFixed(3)); el.style.setProperty("--ty", y.toFixed(3)) })
  }
  useEffect(() => () => cancelAnimationFrame(tiltRaf.current), [])
  const onMove = (e: React.MouseEvent) => {
    const r = stageRef.current?.getBoundingClientRect(); if (!r) return
    setTilt(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2)
  }
  const layer = (depth: number) => ({ transform: `translate3d(calc(var(--tx, 0) * ${depth}px), calc(var(--ty, 0) * ${depth}px), 0)` })

  const headline = m.alive ? "Default alive" : `${Math.round(runway)} months`
  const sub = m.alive ? `break-even in month ${Math.round(be)}` : `runway · raise by month ${m.raiseBy}`

  return (
    <section id="top" className="relative overflow-hidden bg-night text-white">
      <Mesh />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,hsl(var(--night)/.35)_0%,transparent_40%,hsl(var(--night))_100%)]" />
      <div className="gutter relative grid items-center gap-10 pb-14 pt-28 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:pb-16 md:pt-32">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-white/60">
            <span className="size-1.5 rounded-full bg-brand-mint" />For pre-seed and seed founders in Spain
          </span>
          <h1 className="mt-5 max-w-[12ch] text-balance text-[clamp(48px,6.4vw,88px)] font-bold leading-[0.98] tracking-[-0.05em]">
            Know your runway before investors ask.
          </h1>
          <p className="mt-6 max-w-[44ch] text-[clamp(17px,1.6vw,21px)] leading-relaxed text-white/70">Cash forecast, round and cap table, and Spain's public money, worked out from your numbers.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={startFree} className="rm-cta rounded-full bg-brand-blue px-7 py-3.5 text-[16px] font-semibold text-white shadow-[0_10px_30px_-12px_hsl(229_87%_50%/.8)]">Start free</button>
            <button type="button" onClick={onSample} className="rounded-full border border-white/25 px-6 py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-white/10">Try a real company</button>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-[14px] text-white/55">
            <span>Free to start. No card.</span>
          </div>
        </div>

        {/* product shot: one app window, like the real tool, with Bob's note riding on its corner */}
        <div ref={stageRef} onMouseMove={onMove} onMouseLeave={() => setTilt(0, 0)}
          className="relative mx-auto w-full max-w-[560px] pb-10 text-foreground [perspective:1200px]" aria-label={`Live preview for ${m.name}`}>
          <div className="overflow-hidden rounded-[22px] border border-white/20 bg-white shadow-[0_40px_100px_-30px_hsl(230_34%_3%/.9)] transition-transform duration-200 ease-out" style={layer(-6)}>
            <div className="flex items-center gap-2 border-b border-line bg-soft px-4 py-2.5">
              <span className="flex gap-1.5" aria-hidden="true">{[0, 1, 2].map(i => <span key={i} className="size-2.5 rounded-full bg-line" />)}</span>
              <span className="ml-3 flex gap-1 text-[12px] font-medium">
                <span className="rounded-full bg-white px-2.5 py-1 font-semibold shadow-[0_1px_2px_hsl(230_34%_11%/.08)]">Forecast</span>
                <span className="px-2.5 py-1 text-muted-foreground">Round</span>
                <span className="hidden px-2.5 py-1 text-muted-foreground sm:inline">Public money</span>
              </span>
            </div>
            <div className="grid gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-muted-foreground">{m.name} · cash after the round</div>
                  <div className="mt-1 font-mono text-[30px] font-medium tracking-[-0.03em]">{money(raise, s)}</div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${m.alive ? "bg-ok-soft text-ok" : m.onTime ? "bg-sky text-brand-blue" : "bg-warn-soft text-warn"}`}>{m.alive ? "Default alive" : m.onTime ? "On track" : "Needs a fix"}</span>
              </div>
              <div>
                <svg key={key} viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden="true">
                  <defs>
                    <linearGradient id="hfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="hsl(var(--brand-blue))" stopOpacity=".25" /><stop offset="1" stopColor="hsl(var(--brand-blue))" stopOpacity="0" /></linearGradient>
                  </defs>
                  {[0.25, 0.5, 0.75].map(f => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="hsl(var(--line))" strokeDasharray="2 4" />)}
                  <path d={area} fill="url(#hfill)" className="hero-fade" />
                  <path d={d} fill="none" stroke="hsl(var(--brand-blue))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="hero-draw" />
                </svg>
                <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-foreground"><span>Now</span><span>M12</span><span>M24</span><span>M36</span></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-soft p-3.5">
                  <div className="text-[11px] font-medium text-muted-foreground">Runway</div>
                  <div className="mt-0.5 text-[20px] font-bold tracking-[-0.03em]">{headline}</div>
                  <div className="text-[11px] text-muted-foreground">{sub}</div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-soft p-3.5">
                  <svg viewBox="0 0 36 36" className="size-11 shrink-0 -rotate-90" aria-hidden="true">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--line))" strokeWidth="5" />
                    <circle cx="18" cy="18" r="15" fill="none" stroke="hsl(var(--brand-blue))" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(keep / 100) * 94.2} 94.2`} />
                  </svg>
                  <div><div className="font-mono text-[18px] font-medium">{keep.toFixed(1)}%</div><div className="text-[11px] text-muted-foreground">founders keep</div></div>
                </div>
              </div>
            </div>
          </div>

          {/* advisor bubble */}
          <div className="absolute -left-2 bottom-0 w-[64%] max-w-[300px] rounded-2xl rounded-bl-md bg-brand-blue p-3.5 text-white shadow-[0_24px_60px_-24px_hsl(229_87%_40%/.9)] transition-transform duration-200 ease-out hero-pop sm:-left-8" style={layer(18)}>
            <div className="flex items-center gap-2 text-[11px] font-semibold"><BobMark size={18} />Bob <span className="font-medium text-white/70">· checked your forecast</span></div>
            <p className="mt-1.5 text-[13px] leading-snug">{m.alive ? <>Never runs out. Break-even in month <b>{m.base.breakeven}</b>.</> : m.funds.short ? <>You're <b>{compact(m.funds.short, s)}</b> short of your spend plan. Want ways to close it?</> : <>Cash lasts <b>{m.runway} months</b>. Start raising by month <b>{m.raiseBy}</b>.</>}</p>
          </div>
          <span className="sr-only">{isFinite(m.pr.founderPct) ? pct(m.pr.founderPct) : "—"} kept</span>
        </div>
      </div>
    </section>
  )
}
