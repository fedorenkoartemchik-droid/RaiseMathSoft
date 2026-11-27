import { useEffect, useMemo, useRef, useState } from "react"
import { SHOW_SOURCES } from "@/lib/display"
import { RaiseMaths as E } from "@/lib/engine"
import { money, compact, pct, months, CURRENCIES, DEFAULT_CCY, type Region } from "@/lib/format"
import { NumField } from "@/components/NumField"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { INDUSTRIES, convert, type Stage } from "@/lib/benchmarks"
import { GROUPS, type Group } from "@/lib/real-cases"
import { closestCases, filterCases, NO_FILTERS, type Filters, type Money } from "@/lib/case-browse"
import { CaseBadge } from "@/components/CaseBadge"
import { PRESETS, makePlan, cutPatch, convertInputs, type Inputs, type Model, type V, type Preset } from "@/lib/model"
import { useModel } from "@/lib/use-model"
import { UseOfFunds } from "@/components/UseOfFunds"
import type { OnePagerExtra } from "@/lib/onepager"
import { VL_CSS } from "@/lib/onepager-style"
import { Learn } from "@/components/Learn"
import { useLang } from "@/lib/i18n"
import { FundingStack } from "@/components/FundingStack"
import { More } from "@/components/ui/more"
const QUICK = ["blckout", "barglance", "sunnyside", "sobersidekick", "wya", "shoorah"].filter(k => k in PRESETS)
const REAL_COUNT = Object.values(PRESETS).filter(p => p.real).length
import { sizeRaise } from "@/lib/forecast"
import { BenchCard, CapTable, Src } from "@/components/Panels"
import { Downside } from "@/components/Downside"
import { SpainCard } from "@/components/SpainCard"
import { EnisaCard } from "@/components/EnisaCard"
import { SimilarCases } from "@/components/SimilarCases"
import { Forecast } from "@/components/Forecast"
import { GrowChat } from "@/components/GrowChat"
import { HeroFX } from "@/components/HeroFX"
import { SectionHead, Sheets } from "@/components/Landing"
import { ProofStrip, ThreeSteps, Pricing, FinalCta, SiteFooter, WhatYouGet, Examples } from "@/components/Home"
import { FloatingNav } from "@/components/FloatingNav"
import { Dashboard } from "@/components/Dashboard"
import { DataDesk } from "@/components/DataDesk"
import { BobMark, BobHint } from "@/components/BobMark"
import { hint } from "@/lib/bob"
import { useAI } from "@/lib/ai"
import { saveFile } from "@/lib/runtime"
import { SignInDialog, openSignIn } from "@/components/SignIn"
import { Locked, UpgradeDialog } from "@/components/Upgrade"
import { ForAccelerators } from "@/components/ForAccelerators"
import { onePager, usePlan } from "@/lib/paid"
import { useProjects } from "@/lib/projects"
import { QuickStart, openQuickStart, type QuickResult } from "@/components/QuickStart"
import { Import, Gaps, OneLine } from "@/components/Record"
import { presetSources, today, SRC_TONE, SRC_LABEL, type Sources, type SrcKind } from "@/lib/provenance"
import type { ImportResult } from "@/lib/importer"

const GUESSES: Record<string, (keyof Inputs)[]> = {
  blckout: ["raise", "pre", "target", "margin", "costs", "costGrowth", "cash", "growth"],
}
/** A real case: every field is either quoted from its source or an explicit estimate. */
function caseSources(p: Preset): Sources {
  const out = presetSources([])
  for (const k of Object.keys(out) as (keyof Inputs)[]) out[k] = p.src?.[k] ? { kind: "source", at: p.asOf ?? today(), note: p.src[k] } : p.derived?.[k] ? { kind: "derived", at: p.asOf ?? today(), note: p.derived[k] } : { kind: "est", at: today(), note: p.est?.[k] }
  return out
}

const LABEL: Record<V, string> = { good: "On track", warn: "Tight", bad: "Off track" }
const TONE: Record<V, string> = { good: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad" }

const SRC = {
  carta_gap: "https://carta.com/data/linkedin-time-between-rounds-lengthened-2025/",
  carta_dil: "https://carta.com/data/linkedin-dilution-not-rising-vc-data/",
  pitchbook: "https://files.pitchbook.com/website/files/pdf/Q1_2025_European_VC_Valuations_Report_19303.pdf",
  hmrc: "https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm33025",
  yc: "https://bookface-static.ycombinator.com/assets/ycdc/SAFE%20User%20Guide-a47c6588327d73aa2799e61ed7c2cae9f1a0ee9acfa9c43b62039dc06e715832.pdf",
  walk: "https://hunterwalk.com/2025/12/08/does-valuation-or-ownership-matter-more-to-a-seed-vc-yes/",
  sacks: "https://lawwu.github.io/transcripts/SjDmtKF4EZA.html",
  beauhurst: "https://about.beauhurst.com/pdf/the-deal-2026.pdf",
  pg: "https://paulgraham.com/aord.html",
}

const mo = (n: number) => months(n)
const CORE_KEYS: (keyof Inputs)[] = ["raise", "pre", "cash", "mrr", "growth", "margin", "costs", "target"]

/* ---------------------------------------------------------------- slide */

type Slide = { headline: string; bullets: string[] }

function engineSlide(m: Model): Slide {
  const s = m.sym, b = m.base, bear = m.sc.bear
  const th = b.targetHit < b.cashOut ? b.targetHit : Infinity, rb = m.raiseBy
  const noRaise = m.raise <= 0, noTarget = m.target <= 0
  const what = noRaise ? "Our current cash" : money(m.raise, s)
  const headline = m.alive
    ? `${what} takes us to break-even in month ${b.breakeven}${isFinite(th) && !noTarget ? ` and ${money(m.target, s)} MRR by month ${th}` : ""}.`
    : noTarget
      ? `${what} buys ${m.runway} months. We haven't set the milestone the next round needs yet.`
    : m.onTime
      ? `${what} buys ${m.runway} months and gets us to ${money(m.target, s)} MRR by month ${th}, ready for our next round.`
      : `${what} buys ${m.runway} months. Reaching ${money(m.target, s)} MRR before we raise again is our plan's hardest test.`
  const bullets = [
    m.alive
      ? `Cash: we never run out in our base case. The lowest point is ${money(b.trough.cash, s)} in month ${b.trough.month}${isFinite(bear.cashOut) ? `, and ${bear.cashOut - 1} months of runway if growth halves` : ""}.`
      : `Runway: ${m.runway} months in our base case${isFinite(bear.cashOut) ? `, ${bear.cashOut - 1} months if growth halves` : ""}, spending ${money(m.costs, s)} a month today.`,
    m.revStart > 0
      ? `Revenue: starts in month ${m.revStart} at ${money(m.revStartMrr, s)} a month, growing ${pct(m.g, 0)} a month${isFinite(th) && !noTarget ? ` to ${money(m.target, s)} by month ${th}` : ""}.`
      : noTarget ? `Revenue: ${money(m.mrr, s)} a month today, growing ${pct(m.g, 0)} a month. Milestone for the next round: to be set.`
      : `Milestone: ${money(m.mrr, s)} → ${money(m.target, s)} MRR${isFinite(th) ? ` by month ${th}` : ""}, growing ${pct(m.g, 0)} a month today.`,
    m.alive
      ? `Next round: optional. We raise to accelerate, not to survive.`
      : `Next round: we start raising in month ${rb}, leaving ${Math.max(0, b.cashOut - rb)} month${b.cashOut - rb === 1 ? "" : "s"} to close before cash runs out.`,
    noRaise ? (m.sizing?.ok && m.sizing.raise > 0 ? `Terms: none yet. If we raise, the plan sizes the round at ${money(m.sizing.raise, s)}.` : `Terms: none. We are not raising.`)
      : m.pre > 0 ? `Terms: ${money(m.raise, s)} on ${money(m.pre, s)} pre-money${m.leadKind === "fund" ? `, with a ${money(m.lead.lo, s)}–${money(m.lead.hi, s)} lead cheque` : m.leadKind === "crowd" ? ", crowdfunded, no lead" : ", angels and small cheques, no lead"}.`
      : `Terms: ${money(m.raise, s)}; valuation still open.`,
  ]
  return { headline, bullets }
}
const splitLine = (m: Model) => m.funds.rows.filter(r => r.pct > 0).map(r => `${r.label.toLowerCase()} ${r.pct}%`).join(" · ")
const slideText = (sl: Slide, m: Model) =>
  [sl.headline, ...sl.bullets, ...(m.raise > 0 ? [`Split: ${splitLine(m)}`] : [])].join("\n")

/** Every value the engine produced that may legitimately appear on the slide. */
function allowed(m: Model) {
  const b = m.base, bear = m.sc.bear
  const v = [m.raise, m.cash, m.costs, m.mrr, m.target, m.post, m.pre, m.window, m.pool, m.revStart, m.revStartMrr,
    m.runway, m.raiseBy, b.breakeven, b.targetHit, b.trough.cash, b.trough.month, isFinite(bear.cashOut) ? bear.cashOut - 1 : NaN,
    m.g * 100, Math.round(m.g * 100), ...m.funds.rows.flatMap(r => [r.pct, r.amt]),
    m.pr.founderPct * 100, m.pr.newInvestorPct * 100, m.lead.lo, m.lead.hi, parseFloat(mo(m.window)), b.cashOut - m.raiseBy, m.sizing?.ok ? m.sizing.raise : NaN]
  return v.filter(n => isFinite(n))
}

function checklist(sl: Slide, m: Model) {
  const t = slideText(sl, m).toLowerCase()
  return [
    ["Says how much you're raising", /[£$€¥₹₴]|chf|sek|aed|zł/.test(t) && /\d/.test(t)],
    ["Says how long the money lasts", /\d+ months|break-even|never run out/.test(t)],
    ["Names the milestone it reaches", /mrr|revenue/.test(t)],
    ["Shows where the money goes", m.raise > 0 && m.funds.rows.reduce((a, r) => a + r.pct, 0) === 100],
    ["Says when the next round happens", /start raising|next round/.test(t)],
  ] as [string, boolean][]
}

/* ---------------------------------------------------------------- small pieces */

function Pill({ v }: { v: V }) {
  return <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${TONE[v]}`}>
    <span className="size-1.5 rounded-full bg-current" />{LABEL[v]}
  </span>
}

/* ---------------------------------------------------------------- page */

export default function App() {
  const { lang } = useLang()
  const [preset, setPreset] = useState<string>("blckout")
  const [x, setX] = useState<Inputs>(PRESETS.blckout.inputs)
  const [mode, setMode] = useState<"know" | "size">("know")
  const [region, setRegion] = useState<Region>(PRESETS.blckout.region)
  const [ccy, setCcy] = useState(PRESETS.blckout.ccy)
  const [industry, setIndustry] = useState(PRESETS.blckout.industry)
  const [stage, setStage] = useState<Stage>(PRESETS.blckout.stage)
  const [src, setSrc] = useState<Sources>(() => presetSources(GUESSES.blckout))
  const [caseRef, setCaseRef] = useState("blckout") // the last loaded case, kept so its sources stay visible after edits
  const [, setBase] = useState<Inputs>(PRESETS.blckout.inputs) // kept for the practice sliders (not on the front page right now)
  const [tab, setTab] = useState<Tab>("dashboard")
  // four pages: the landing, the tool (#app), the data desk (#data-desk) and Learn (#learn). Only a plain #name survives in an artifact link.
  const pageOf = (h: string) => h === "#data-desk" ? "data" as const : h === "#app" ? "app" as const : /^#learn(-[1-9])?$/.test(h) ? "learn" as const : null
  const [page, setPage] = useState<"home" | "data" | "learn" | "app">(() => (typeof location !== "undefined" && pageOf(location.hash)) || "home")
  const proj = useProjects()
  const [pid, setPid] = useState<string | null>(null) // the saved company being edited, once the user changes anything
  const goTab = (t: string) => {
    setTab((TABS.some(x => x.id === t) ? t : "dashboard") as Tab)
    // the tool has its own page (#app); opening any screen goes there, at the top
    if (location.hash !== "#app") { location.hash = "app"; setPage("app") }
    window.scrollTo({ top: 0, behavior: "auto" })
  }
  useEffect(() => {
    const on = () => {
      const h = location.hash
      const to = pageOf(h)
      if (to) { setPage(to); window.scrollTo(0, 0); return }
      setPage(p => {
        if (p !== "home" && h) setTimeout(() => document.getElementById(h.slice(1))?.scrollIntoView({ block: "start" }), 60)
        return "home"
      })
    }
    window.addEventListener("hashchange", on); return () => window.removeEventListener("hashchange", on)
  }, [])
  // "Start free" anywhere: straight into the tool on the sample company, no questions first
  useEffect(() => {
    const on = () => goTab("dashboard")
    window.addEventListener("rm:start", on); return () => window.removeEventListener("rm:start", on)
  }, [])
  // in-page links to old section anchors open the matching screen of the tool
  useEffect(() => {
    const map: Record<string, Tab> = { "#forecast": "forecast", "#funds": "funds", "#slide": "pitch", "#grow": "bob", "#try": "numbers", "#round": "round", "#cases": "cases", "#bob": "bob" }
    const on = (e: MouseEvent) => { const a = (e.target as HTMLElement)?.closest?.("a[href^='#']") as HTMLAnchorElement | null; const t = a && map[a.getAttribute("href") || ""]; if (t) { e.preventDefault(); goTab(t) } }
    document.addEventListener("click", on); return () => document.removeEventListener("click", on)
  }, [])
  // In "size" mode the page runs on the recommended raise, so every answer below reflects it.
  const sized = useMemo(() => sizeRaise({ ...makePlan(x), raise: 0 }, Math.max(0, x.buffer) / 100), [x])
  const xEff = useMemo(() => mode === "size" && sized.ok ? { ...x, raise: sized.raise } : x, [x, mode, sized])
  const m = useModel(xEff, region, ccy, !!PRESETS[caseRef]?.crowd && preset !== "custom")
  const r = region
  const stamp = (keys: (keyof Inputs)[], kind: SrcKind, note?: string) => setSrc(prev => { const n = { ...prev }; for (const k of keys) n[k] = { kind, at: today(), note }; return n })
  const LIMITS: Partial<Record<keyof Inputs, [number, number]>> = { margin: [0, 100], growth: [0, 300], costGrowth: [0, 100], pool: [0, 50], buffer: [0, 100], window: [0, 36], revStart: [0, 47], s1: [0, 100], s2: [0, 100], idisc: [0, 90] }
  const set = <K extends keyof Inputs>(k: K) => (v: Inputs[K]) => {
    const lim = LIMITS[k]
    const val = (lim && typeof v === "number" ? Math.min(lim[1], Math.max(lim[0], v)) : v) as Inputs[K]
    setPreset("custom"); setX(p => ({ ...p, [k]: val })); stamp([k], "you")
  }
  const patch = (p: Partial<Inputs>) => { setPreset("custom"); setX(prev => ({ ...prev, ...p })); stamp(Object.keys(p) as (keyof Inputs)[], "you") }
  const apply = (p: Partial<Inputs>) => { setPreset("custom"); setX(prev => ({ ...prev, ...p })); stamp(Object.keys(p) as (keyof Inputs)[], "advisor") }
  // switching currency converts every amount at the ECB rate, so the company stays the same size
  const [fxNote, setFxNote] = useState<string | null>(null)
  const switchCcy = (to: string) => {
    if (to === ccy) return
    const conv = convertInputs(x, ccy, to)
    if (conv) { setX(conv); setBase(conv); setFxNote(null) }
    else setFxNote(`The ECB doesn't publish a ${convert(1, ccy, "EUR") == null ? ccy : to} rate, so the amounts were kept as typed.`)
    setCcy(to)
  }
  const load = (k: string) => { const p = PRESETS[k]; setPid(null); setFxNote(null); setPreset(k); setCaseRef(k); setMode("know"); setX(p.inputs); setBase(p.inputs); setRegion(p.region); setCcy(p.ccy); setIndustry(p.industry); setStage(p.stage); setAi(null); setSrc(p.real ? caseSources(p) : presetSources(GUESSES[k] ?? [])) }
  const importNumbers = (r: ImportResult, picked: (keyof Inputs)[]) => {
    setCaseRef("")
    const patch: Partial<Inputs> = {}
    for (const f of r.found) if (picked.includes(f.key)) (patch as any)[f.key] = f.key === "revStart" || f.key === "window" ? Math.max(0, Math.round(f.value)) : Math.max(0, f.value)
    if (r.company && preset !== "custom") patch.name = r.company
    setPreset("custom"); setX(prev => { const n = { ...prev, ...patch, blurb: `Numbers read from ${r.file}. Check anything tagged Deck, then fill the gaps.` }; setBase(n); return n })
    setSrc(prev => { const n = { ...prev }; for (const f of r.found) if (picked.includes(f.key)) n[f.key] = { kind: "deck", at: today(), note: f.where ? f.where.replace(/^page\s*/i, "p.").slice(0, 14) : r.file.slice(0, 14) }; return n })
    const c = CURRENCIES.find(c => r.currency && (c.code === r.currency.toUpperCase() || c.sym.trim() === r.currency))
    if (c) setCcy(c.code)
    setMode("know")
    document.getElementById("raise")?.focus()
  }
  const importSheet = (patch: Partial<Inputs>, keys: (keyof Inputs)[], file: string) => {
    setCaseRef(""); setPreset("custom"); setMode("know")
    setX(prev => { const n = { ...prev, ...patch, blurb: `Numbers from ${file}. Anything not in the file keeps its old value and tag.` }; setBase(n); return n })
    setSrc(prev => { const n = { ...prev }; for (const k of keys) n[k] = { kind: "deck", at: today(), note: file.slice(0, 14) }; return n })
    goTab("numbers")
  }
  // signed-in users: every edit is saved to their account, a second after they stop typing
  useEffect(() => {
    if (!proj.signedIn || preset !== "custom") return
    proj.save(pid, x.name, { x, src, region, ccy, industry, stage }, setPid)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [x, src, region, ccy, industry, stage, proj.signedIn])
  const openSaved = async (id: string) => {
    const d = await proj.load(id); if (!d?.x) return
    setPid(id); setCaseRef(""); setPreset("custom"); setMode("know")
    setX({ ...PRESETS.blckout.inputs, ...d.x }); setBase({ ...PRESETS.blckout.inputs, ...d.x }); setSrc(d.src ?? {})
    if (d.region) setRegion(d.region); if (d.ccy) setCcy(d.ccy); if (d.industry) setIndustry(d.industry); if (d.stage) setStage(d.stage)
  }
  const applyQuick = (q: QuickResult, c: string) => {
    setPid(null); setCaseRef(""); setPreset("custom"); setMode("know"); setAi(null)
    setX(q.x); setBase(q.x); setCcy(c); setRegion(c === "GBP" ? "uk" : c === "USD" ? "us" : "eu")
    const s = presetSources([])
    for (const k of q.you) s[k] = { kind: "you", at: today() }
    for (const [k, note] of Object.entries(q.est)) s[k as keyof Inputs] = { kind: "est", at: today(), note }
    setSrc(s); goTab("forecast")
  }
  const focusField = (id: string) => { const el = document.getElementById(id); if (!el) { (document.querySelector('[data-state="closed"] button') as HTMLElement | null)?.click(); setTimeout(() => document.getElementById(id)?.focus(), 250); return } el.focus(); el.scrollIntoView({ block: "center", behavior: "smooth" }) }
  const industryLabel = INDUSTRIES.find(i => i.id === industry)?.label ?? "All industries"

  const draft = useMemo(() => engineSlide(m), [m])
  const [ai, setAi] = useState<{ slide: Slide; key: string } | null>(null)
  const key = JSON.stringify(x) + r + ccy
  const slide = ai && ai.key === key ? ai.slide : draft
  const check = E.validateNumbers(slideText(slide, m), allowed(m))
  const items = checklist(slide, m)

  const srcCount = (Object.keys(src) as (keyof Inputs)[]).filter(k => CORE_KEYS.includes(k))
  const opExtra: OnePagerExtra = {
    headline: slide.headline,
    sources: { typed: srcCount.filter(k => ["you", "deck", "advisor"].includes(src[k]!.kind)).length, sourced: srcCount.filter(k => ["source", "derived"].includes(src[k]!.kind)).length, est: srcCount.filter(k => ["est", "example"].includes(src[k]!.kind)).length },
    cites: PRESETS[caseRef]?.real ? PRESETS[caseRef].cites : undefined, asOf: PRESETS[caseRef]?.real ? PRESETS[caseRef].asOf : undefined,
  }
  const verdicts: [string, V][] = [["Runway", m.vd.runway], ["Milestone", m.vd.growth], ["Dilution", m.vd.dilution]]
  const P = m.sym.trim()

  const k1 = m.alive ? "∞" : String(m.runway), k2 = m.alive ? "—" : `M${m.raiseBy}`, k4 = isFinite(m.base.targetHit) && m.target > 0 ? `M${m.base.targetHit}` : "—"
  const status: [string, string] = m.alive ? ["Default alive", "bg-ok-soft text-ok"] : m.onTime ? ["Milestone on track", "bg-ok-soft text-ok"] : m.vd.runway === "bad" ? ["Runway short", "bg-bad-soft text-bad"] : ["Milestone late", "bg-warn-soft text-warn"]
  const panelHint = hint(tab, m)
  const toolEl = (
      <>
        {/* ------------------------------------------------ the tool */}
        <section id="tool" className="relative scroll-mt-24 pb-16">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[300px] bg-night bg-[radial-gradient(45%_90%_at_85%_0%,hsl(var(--brand-blue)/.45)_0%,transparent_70%)] md:h-[320px]" />
          <div className="gutter relative flex flex-wrap items-end justify-between gap-4 pt-28 text-white md:pt-32">
            <div><span className="inline-flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-white/60"><span className="size-1.5 rounded-full bg-brand-mint" />{lang === "es" ? "Tu plan" : "Your plan"}</span>
            <h1 className="mt-3 text-[clamp(30px,3.8vw,48px)] font-bold leading-none tracking-[-0.045em]">{m.name}</h1>
            <p className="mt-2 text-[15px] text-white/65">{lang === "es" ? "Elige una empresa real o usa tus números." : "Pick a real company or use your own numbers."}</p></div>
            <button type="button" onClick={openQuickStart} className="rm-cta rounded-full bg-brand-blue px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_10px_30px_-12px_hsl(229_87%_50%/.8)]">{lang === "es" ? "Poner mis números" : "Enter my numbers"}</button>
          </div>
          <div className="relative mx-auto mt-8 max-w-[1360px] px-[max(12px,env(safe-area-inset-left,0px))] xl:px-5">
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[22px] bg-card lift xl:grid-cols-[196px_minmax(0,1fr)]">
              <nav aria-label="Tool screens" className="flex gap-1 overflow-x-auto border-b bg-soft p-2 xl:flex-col xl:overflow-visible xl:border-b-0 xl:border-r xl:p-3">
                {TABS.map((t, i) => (<span key={t.id} className="contents">
                  {t.group && t.group !== TABS[i - 1]?.group && <span className="shrink-0 self-center px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground xl:mt-3 xl:self-start xl:pb-1">{lang === "es" ? GROUP_ES[t.group] : t.group}</span>}
                  <button type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}
                    className={`flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-left text-[14px] ${t.id === "bob" ? `xl:mt-auto bg-navy text-white ${tab === "bob" ? "font-semibold ring-2 ring-brand-blue ring-offset-2 ring-offset-soft" : ""}` : tab === t.id ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_hsl(230_34%_11%/.08)]" : "text-muted-foreground hover:text-foreground"}`}>
                    <span className="flex items-center gap-2">{t.id === "bob" && <BobMark size={18} />}{lang === "es" ? t.es : t.label}</span>
                    {t.id === "cases" && <span className="hidden text-[11px] text-muted-foreground xl:inline">{REAL_COUNT}</span>}
                  </button>
                  {t.id === "cases" && <a href="#data-desk" className="flex shrink-0 items-center whitespace-nowrap rounded-xl px-3 py-2 text-[14px] font-medium text-brand-blue no-underline hover:underline">{lang === "es" ? "Datos →" : "Data desk →"}</a>}</span>
                ))}
              </nav>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-5 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 text-[18px] font-semibold tracking-[-0.02em]">{m.name}{m.raise > 0 ? <span className="font-normal text-muted-foreground"> · {money(m.raise, m.sym)} at {money(m.pre, m.sym)} pre</span> : <span className="font-normal text-muted-foreground"> · not raising</span>}</div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${status[1]}`}>{status[0]}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                  {[[k1, "Months of runway"], [k2, "Start raising"], [pct(m.pr.founderPct, 0), "Founders keep"], [k4, m.target > 0 ? `${compact(m.target, m.sym)} MRR milestone` : "No milestone set"]].map(([v, l]) => (
                    <div key={l} className="rounded-2xl border border-line px-4 py-3"><div className="text-[24px] font-semibold leading-tight tracking-[-0.03em]">{v}</div><div className="text-[12px] text-muted-foreground">{l}</div></div>
                  ))}
                </div>
                {tab !== "dashboard" && <BobHint text={panelHint} cta="Ask Bob" onCta={() => setTab("bob")} />}
                {tab === "dashboard" && <Dashboard m={m} industry={industry} go={goTab} realCount={REAL_COUNT} />}

                {tab === "numbers" && <div id="try" className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-soft px-3 py-2.5 text-[13px]">
            {proj.signedIn ? <>
              <span className="font-semibold">Your companies</span>
              <select aria-label="Your saved companies" value={pid ?? ""} onChange={e => e.target.value && openSaved(e.target.value)} className="min-h-[36px] max-w-full rounded-full border border-input bg-card px-3 font-semibold">
                <option value="">{proj.list.length ? "Open a saved company…" : "Nothing saved yet"}</option>
                {proj.list.map(p => <option key={p.id} value={p.id}>{p.name} · {new Date(p.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</option>)}
              </select>
              <span className="text-muted-foreground">{proj.status === "saving" ? "Saving…" : proj.status === "saved" ? "Saved to your account" : proj.status === "error" ? "Couldn't save. Check your connection." : proj.status === "full" ? "You've reached 50 saved companies. Delete one to save more." : preset === "custom" ? "" : "Edit any number and it saves as your own copy."}</span>
              {pid && <button type="button" onClick={() => { proj.remove(pid); setPid(null) }} className="ml-auto font-semibold text-bad">Delete this one</button>}
            </> : <span className="text-muted-foreground"><button type="button" onClick={openSignIn} className="font-semibold text-brand-blue">Sign in</button> to save your numbers and come back to them.</span>}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-muted-foreground">Load:</span>
            {QUICK.filter(k => PRESETS[k]).map(k => { const p = PRESETS[k]; return (
              <button key={k} type="button" onClick={() => load(k)} aria-pressed={preset === k}
                className={`rounded-full border px-4 py-2 text-sm font-semibold ${preset === k ? "border-ink bg-ink text-ink-fg" : p.real ? "border-input bg-card hover:border-foreground" : "border-brand-blue/40 bg-sky/60 hover:border-brand-blue"}`}>
                {p.inputs.name}
              </button>
            ) })}
            <label className="sr-only" htmlFor="case-pick">All {REAL_COUNT} real companies</label>
            <select id="case-pick" value={PRESETS[preset]?.real && !QUICK.includes(preset) ? preset : ""} onChange={e => e.target.value && load(e.target.value)}
              className="min-h-[40px] max-w-full rounded-full border border-input bg-card px-4 py-2 text-sm font-semibold">
              <option value="">All {REAL_COUNT} real companies…</option>
              {GROUPS.map(g => {
                const ks = Object.keys(PRESETS).filter(k => PRESETS[k].real && PRESETS[k].group === g.id).sort((a, b) => (PRESETS[b].score ?? 0) - (PRESETS[a].score ?? 0) || PRESETS[a].inputs.name.localeCompare(PRESETS[b].inputs.name))
                return ks.length ? <optgroup key={g.id} label={g.label}>{ks.map(k => <option key={k} value={k}>{PRESETS[k].inputs.name} — {PRESETS[k].score}/8 from sources</option>)}</optgroup> : null
              })}
            </select>
            {preset === "custom" && <span className="rounded-full bg-soft px-3 py-2 text-sm text-muted-foreground">Your numbers</span>}
          </div>
          
          {PRESETS[caseRef]?.real && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{PRESETS[caseRef].inputs.name} · as of {PRESETS[caseRef].asOf}{preset === "custom" ? " · edited by you" : ""} · sources</span>
              {PRESETS[caseRef].cites!.map(c => <a key={c.url} href={c.url} target="_blank" rel="noopener" className="font-semibold text-brand-blue underline underline-offset-2">{c.label}</a>)}
            </div>
          )}
          <p className="mt-3 max-w-[66ch] text-[15px] text-muted-foreground">{preset !== "custom" ? PRESETS[preset].inputs.blurb : "You've changed the numbers. Everything below has updated."}</p>
          <More label="What the tags on each number mean" className="mt-2"><div className="flex flex-wrap items-center gap-1.5 text-[12px]" aria-label="What the tags on each number mean">
            {([["source", "quoted"], ["derived", "arithmetic on quotes"], ["est", "assumption"], ["example", "placeholder"], ["you", "yours"], ["deck", "from your file"], ["advisor", "from Bob"]] as [SrcKind, string][]).map(([k, t]) => (
              <span key={k} className="inline-flex items-center gap-1"><span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] ${SRC_TONE[k]}`}>{SRC_LABEL[k]}</span>{t}</span>
            ))}
          </div></More>

          <div className="mt-6"><Import sym={m.sym} onUse={importNumbers} /></div>

          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.2fr)]">
            {/* inputs */}
            <form onSubmit={e => e.preventDefault()} className="min-w-0 rounded-[18px] bg-card lift p-5 sm:p-7 lg:sticky lg:top-[calc(env(safe-area-inset-top,0px)+16px)]">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-[-0.02em]">The numbers</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-full bg-soft p-1" role="group" aria-label="Market for benchmarks">
                    {([["uk", "UK"], ["eu", "Europe"], ["us", "US"]] as [Region, string][]).map(([k, l]) => (
                      <button key={k} type="button" aria-pressed={region === k}
                        onClick={() => { setRegion(k); switchCcy(DEFAULT_CCY[k]); if (k !== "uk" && x.inst === "asa") set("inst")("postSafe") }}
                        className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${region === k ? "bg-ink text-ink-fg" : "text-muted-foreground"}`}>{l}</button>
                    ))}
                  </div>
                  <label className="sr-only" htmlFor="ccy">Currency</label>
                  <select id="ccy" value={ccy} onChange={e => switchCcy(e.target.value)}
                    className="h-[38px] rounded-full border border-transparent bg-soft px-3 text-[13px] font-semibold outline-none focus:border-brand-blue">
                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.sym.trim() === c.code ? c.code : `${c.sym.trim()} ${c.code}`}</option>)}
                  </select>
                </div>
              </div>
              <p className="-mt-2 mb-4 text-[13px] text-muted-foreground">{fxNote ?? <>Amounts in {m.ccy}. Switching currency converts them at the ECB reference rate of 4 Nov 2026{SHOW_SOURCES && <> (<Src href="https://www.ecb.europa.eu/stats/shared/pdf/eurofxref.pdf">ECB</Src>)</>}.</>}</p>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">The raise</div>
                <div className="inline-flex rounded-full bg-soft p-1" role="group" aria-label="Do you know how much to raise?">
                  {([["know", "I know my number"], ["size", "Tell me my number"]] as const).map(([k, l]) => (
                    <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}
                      className={`rounded-full px-3 py-1 text-[12px] font-semibold ${mode === k ? "bg-ink text-ink-fg" : "text-muted-foreground"}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {mode === "know"
                  ? <NumField id="raise" src={src.raise} label="Amount you're raising" value={x.raise} onChange={set("raise")} prefix={P} />
                  : <NumField id="buffer" src={src.buffer} label="Safety buffer" value={x.buffer} onChange={set("buffer")} suffix="%" decimal help="Extra on top of what the plan needs, because things take longer than planned. 20–30% is common." />}
                <NumField id="pre" src={src.pre} label="Company value before the money (pre-money)" value={x.pre} onChange={set("pre")} prefix={P}
                  help="Pre-money valuation: what the company is worth before the new investment. Post-money = pre-money + the raise." />
              </div>

              <div className="mt-6 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Revenue</div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <NumField id="mrr" src={src.mrr} label="Revenue per month today (MRR)" value={x.mrr} onChange={set("mrr")} prefix={P} help="MRR: monthly recurring revenue. Put 0 if you aren't charging yet and set when revenue starts under More options." />
                <NumField id="growth" src={src.growth} label="How fast revenue grows each month" value={x.growth} onChange={set("growth")} suffix="%" decimal />
                <NumField id="target" src={src.target} label="Revenue per month the next round needs" value={x.target} onChange={set("target")} prefix={P}
                  help="The monthly revenue you think investors will want to see before your next round." />
                <NumField id="margin" src={src.margin} label="What's left of each sale (gross margin)" value={x.margin} onChange={set("margin")} suffix="%" decimal
                  help="What's left of each sale after the direct cost of delivering it: app-store fees, payment fees, hosting per user. Software is often 70–85%." />
              </div>

              <div className="mt-6 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Costs</div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <NumField id="costs" src={src.costs} label={x.usePlan && x.items.length ? "Monthly costs today, before the plan" : "Monthly costs today"} value={x.costs} onChange={set("costs")} prefix={P}
                  help="Everything you spend each month: salaries, freelancers, tools, marketing, rent. Not reduced by revenue: the forecast does that." />
                {x.usePlan && x.items.length
                  ? <div className="grid content-end gap-1.5 text-[13px] text-muted-foreground"><span className="font-medium text-foreground">Costs grow</span><span className="rounded-xl bg-soft px-3.5 py-3">Line by line, from your <a href="#funds" className="font-semibold text-brand-blue">spend plan ↓</a></span></div>
                  : <NumField id="costGrowth" src={src.costGrowth} label="Costs grow per month" value={x.costGrowth} onChange={set("costGrowth")} suffix="%" decimal
                  help="How fast spending rises as you hire and market. 2–5% a month is common after a raise." />}
              </div>

              <Accordion type="single" collapsible className="mt-5">
                <AccordionItem value="more" className="border-b-0 border-t">
                  <AccordionTrigger className="text-[15px] font-semibold hover:no-underline">More options</AccordionTrigger>
                  <AccordionContent>
                    <div className="grid gap-4 pt-1 sm:grid-cols-2">
                      <NumField id="revStart" src={src.revStart} label="Revenue starts in month" value={x.revStart} onChange={set("revStart")}
                        help="For apps that stay free first. Revenue is zero until this month." />
                      <NumField id="revStartMrr" src={src.revStartMrr} label="Revenue in the first paid month" value={x.revStartMrr} onChange={set("revStartMrr")} prefix={P}
                        help="Used only when revenue starts later. It then grows at your monthly growth rate." />
                      <NumField id="cash" src={src.cash} label="Cash in the bank now" value={x.cash} onChange={set("cash")} prefix={P} />
                      <NumField id="window" src={src.window} label="Months it takes to close the next round" value={x.window} onChange={set("window")} suffix="months"
                        help="How long the next raise takes. Startups usually need 3–6 months." />
                      <NumField id="pool" src={src.pool} label="Shares kept for future hires (option pool)" value={x.pool} onChange={set("pool")} suffix="%" decimal
                        help="Shares set aside for future hires. Investors usually ask for it to be topped up before they invest, so it comes out of the founders' side." />
                      <div className="grid gap-1.5">
                        <label htmlFor="inst" className="text-[13px] font-semibold">Money already raised</label>
                        <select id="inst" value={x.inst} onChange={e => set("inst")(e.target.value as Inputs["inst"])}
                          className="min-h-[50px] rounded-2xl border border-transparent bg-soft px-4 text-[15px] font-semibold outline-none focus:border-brand-blue">
                          <option value="none">Nothing yet</option>
                          <option value="asa" disabled={r !== "uk"}>UK ASA (SEIS/EIS)</option>
                          <option value="postSafe">US post-money SAFE</option>
                        </select>
                      </div>
                      {x.inst !== "none" && <>
                        <NumField id="iamt" src={src.iamt} label="How much" value={x.iamt} onChange={set("iamt")} prefix={P} />
                        <NumField id="idisc" src={src.idisc} label="Discount" value={x.idisc} onChange={set("idisc")} suffix="%" decimal />
                        <NumField id="icap" src={src.icap} label={x.inst === "asa" ? "Valuation cap (optional)" : "Post-money cap"} value={x.icap} onChange={set("icap")} prefix={P} />
                        <p className={`text-[13px] sm:col-span-2 ${x.inst === "asa" && m.ccy === "GBP" && x.iamt > 250000 ? "text-warn" : "text-muted-foreground"}`}>
                          {x.inst === "asa"
                            ? <>{m.ccy === "GBP" && x.iamt > 250000 && "That's above the £250,000 SEIS limit, so part of it can't be SEIS. "}For SEIS/EIS relief an ASA must convert within 6 months, with no refund or interest{SHOW_SOURCES && <> (<Src href={SRC.hmrc}>HMRC</Src>)</>}. It converts at the round price minus the discount.</>
                            : <>A post-money SAFE owns amount ÷ cap before this round, then gets diluted by the new money and the option pool{SHOW_SOURCES && <> (<Src href={SRC.yc}>YC</Src>)</>}. Leave the cap at 0 to use this round's post-money.</>}
                        </p>
                      </>}
                    </div>
                    <p className="mt-5 text-[13px] text-muted-foreground">Where the money goes is set in <a href="#funds" className="font-semibold text-brand-blue">Use of funds ↓</a>, as a quick split or line by line.</p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              <div className="mt-5"><Gaps x={x} src={src} focus={focusField} /></div>
            </form>

            {/* results */}
            <div className="grid min-w-0 gap-4" aria-live="polite" aria-atomic="false">
              {mode === "size" && <SizeCard m={m} x={x} onUse={() => { apply({ raise: m.raise }); setMode("know") }} />}
              <FixList m={m} x={x} mode={mode} sized={sized} verdicts={verdicts} apply={apply} />
              <OneLine m={m} />

              <div className="grid gap-4">
                  <Answer q="How long does the money last?" v={m.vd.runway}
                    a={m.alive ? `It doesn't run out. Revenue covers costs from month ${m.base.breakeven}.` : `${m.runway} months. Start raising by month ${m.raiseBy}.`}
                    why={<>{money(m.cash + m.raise, m.sym)} in total. {m.alive ? <>Lowest cash: {money(m.base.trough.cash, m.sym)} in month {m.base.trough.month}. </> : <>Cash runs out in month {m.base.cashOut}. </>}{isFinite(m.sc.bear.cashOut) ? <>If growth halves, it lasts {m.sc.bear.cashOut - 1} months. </> : <>Even if growth halves, it doesn't run out. </>}The median gap from seed to Series A is about 2 years{SHOW_SOURCES && <> (<Src href={SRC.carta_gap}>Carta</Src>)</>}. <a href="#forecast" className="font-semibold text-brand-blue">See the forecast ↓</a></>} />
                  <Answer q="Can you hit the milestone in time?" v={m.target <= 0 ? "warn" : m.vd.growth}
                    a={m.target <= 0 ? "No milestone set. Put in the monthly revenue the next round needs."
                      : m.onTime
                      ? (isFinite(m.base.targetHit) ? `Yes. ${money(m.target, m.sym)} MRR in month ${m.base.targetHit}${m.alive ? "" : `, before you'd start raising in month ${m.raiseBy}`}.` : `Not within ${m.plan.horizon} months, but revenue covers costs from month ${m.base.breakeven}, so there's no deadline.`)
                      : isFinite(m.base.targetHit) && m.base.targetHit <= m.base.cashOut ? `Late. It lands in month ${m.base.targetHit}, after you'd have to start raising (month ${m.raiseBy}).` : "Not before the money runs out."}
                    why={<>{m.revStart > 0 ? <>Revenue starts in month {m.revStart} at {money(m.revStartMrr, m.sym)} a month and grows {pct(m.g, 0)} a month. </> : <>{money(m.mrr, m.sym)} today, growing {pct(m.g, 0)} a month. </>}
                      {!m.onTime && (m.fx.faster != null ? (m.fx.faster <= 0.2 ? <>To get there in time you'd need about {pct(m.fx.faster)} a month (faster growth also pushes the raise deadline back). </> : <>Getting there in time would take {pct(m.fx.faster)} growth a month, which isn't realistic. Change the plan instead. </>) : isFinite(m.req) ? <>Getting there in time would take over 50% growth a month, which isn't realistic. Change the plan instead. </> : null)}
                      {m.g > 0.15 && <>Growth above ~15–20% a month is hard to keep up for long (rule of thumb), so check the bear case. </>}
                      {!m.onTime && <a href="#forecast" className="font-semibold text-brand-blue">See the fixes ↓</a>}</>} />
              </div>
            </div>
          </div>
                </div>}
                {tab === "forecast" && <Forecast m={m} apply={apply} bare />}
                {tab === "compare" && <div id="compare" className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] bg-card lift p-4 sm:p-5">
                    <label htmlFor="cmp-industry" className="text-[17px] font-semibold tracking-[-0.02em]">Your industry</label>
                    <select id="cmp-industry" value={industry} onChange={e => setIndustry(e.target.value)}
                      className="h-11 min-w-0 flex-1 rounded-full border border-line bg-soft px-4 text-[15px] font-semibold outline-none focus:border-brand-blue sm:max-w-[320px]">
                      {INDUSTRIES.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
                    </select>
                    <span className="basis-full text-[13px] text-muted-foreground">Everything below follows it: Spanish companies from filed accounts, round sizes in {r === "us" ? "the US" : "Europe"}, and real startups from the case library.</span>
                  </div>
                  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-2">
                    <SpainCard m={m} industry={industry} />
                    <div className="grid min-w-0 content-start gap-4">
                      <BenchCard m={m} industry={industry} setIndustry={setIndustry} stage={stage} setStage={setStage} hidePicker />
                      <SimilarCases industry={industry} current={caseRef} onLoad={k => { load(k); setTab("numbers") }} onAll={() => setTab("cases")} />
                    </div>
                  </div>
                </div>}
                {tab === "public" && <FundingStack />}
                {tab === "funds" && <UseOfFunds m={m} x={x} set={set} isReal={!!PRESETS[caseRef]?.real} bare />}
                {tab === "round" && <div id="round" className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
                  <div className="grid min-w-0 content-start gap-4">
                    <Answer q="How much of the company do you keep?" v={m.vd.dilution}
                      a={`You keep ${pct(m.pr.founderPct)}. New investors get ${pct(m.pr.newInvestorPct)}.`}
                      why={r !== "us"
                        ? <>European seed rounds sell about 25% at the median{SHOW_SOURCES && <> (<Src href={SRC.pitchbook}>PitchBook</Src> round size ÷ post-money, my arithmetic)</>}, so up to 25% is normal and 25–30% is tight.</>
                        : <>The US seed median is 19% and fewer than 10% of rounds sell 30% or more{SHOW_SOURCES && <> (<Src href={SRC.carta_dil}>Carta</Src>)</>}.</>} />
                    <Answer q="Who can lead this round?" badge="Lead"
                      a={m.leadKind === "none" ? "No round, no lead." : m.leadKind === "crowd" ? "Crowdfunded: no lead investor." : m.leadKind === "small" ? "Too small for a fund to lead." : `A fund writing ${money(m.lead.lo, m.sym)}–${money(m.lead.hi, m.sym)}.`}
                      why={m.leadKind === "fund" ? <>Rule of thumb: the lead takes 40–60% of the round, here {pct(m.lead.ownLo)}–{pct(m.lead.ownHi)} of the company. Seed leads often target 10–15% ownership{SHOW_SOURCES && <> (<Src href={SRC.walk}>Hunter Walk</Src>, one fund's view)</>}.</> : <>Rounds under about {money(150000, m.sym)} are usually angels, grants or a platform. Funds rarely write cheques under {money(100000, m.sym)}.</>} />
                    {r !== "us" && <EnisaCard m={m} onChange={patch} />}
                    <button type="button" onClick={() => setTab("compare")} className="justify-self-start rounded-full bg-sky px-4 py-2 text-[14px] font-semibold text-brand-blue">Compare this round with your industry →</button>
                  </div>
                  <div className="grid min-w-0 content-start gap-4"><CapTable m={m} /><Downside m={m} /><Working m={m} /></div>
                </div>}
                {tab === "pitch" && <SlideSection m={m} slide={slide} check={check} items={items} onAi={s => setAi({ slide: s, key })} isAi={!!(ai && ai.key === key)} extra={opExtra} bare />}
                {tab === "bob" && <GrowChat m={m} x={x} industry={industry} industryLabel={industryLabel} apply={apply} onTab={goTab} />}
                {tab === "cases" && <CaseGrid current={caseRef} me={{ industry, stage, inputs: x, group: PRESETS[caseRef]?.group as Group | undefined }} onLoad={k => { load(k); setTab("numbers") }} />}
              </div>
            </div>
          </div>
        </section>
        <div className="band"><section id="sheets" className="gutter scroll-mt-20 py-16 md:py-20">
          <SectionHead title="Bring your spreadsheet" side="Drop it in, and take it back to Excel any time." />
          <Sheets m={m} x={x} onImport={importSheet} />
        </section></div>
      </>
  )
  return (
    <TooltipProvider delayDuration={150}>
      <FloatingNav go={goTab} />
      <SignInDialog />
      <UpgradeDialog />
      <QuickStart onDone={applyQuick} />
      {page === "data" ? <DataDesk m={m} industry={industry} setIndustry={setIndustry} onTool={goTab} /> : page === "learn" ? <Learn onTool={goTab} seed={preset === "custom" ? { cash: x.cash, spend: x.costs + x.mrr * (1 - x.margin / 100), revenue: x.mrr } : undefined} /> : page === "app" ? <main>{toolEl}</main> : <main>
        <HeroFX m={m} onSample={() => goTab("numbers")} />
        <ProofStrip />
        <WhatYouGet go={goTab} />
        <Examples onLoad={k => { load(k); goTab("numbers") }} />
        <ThreeSteps />
        <ForAccelerators />
        <Pricing />
        <FinalCta />
      </main>}
      <SiteFooter go={goTab} />
      <button type="button" onClick={() => goTab("bob")} className="fixed bottom-[calc(16px+env(safe-area-inset-bottom,0px))] right-[calc(16px+env(safe-area-inset-right,0px))] z-30 flex items-center gap-2.5 rounded-full bg-navy py-2 pl-2 pr-4 text-[14px] font-semibold text-white shadow-[0_18px_40px_-16px_hsl(230_34%_11%/.6)]">
        <BobMark size={28} />{lang === "es" ? "Pregunta a Bob" : "Ask Bob"}
      </button>
    </TooltipProvider>
  )
}

/* ---------------------------------------------------------------- sections */

type Tab = "dashboard" | "numbers" | "forecast" | "compare" | "funds" | "round" | "public" | "pitch" | "bob" | "cases"
// grouped by job, as the front-page menu is: Plan the money, Shape the round, Compare. Bob sits at the bottom.
const GROUP_ES = { Plan: "Planifica", Raise: "Levanta", Compare: "Compara" } as const
const TABS: { id: Tab; label: string; es: string; group?: "Plan" | "Raise" | "Compare" }[] = [
  { id: "dashboard", label: "Dashboard", es: "Panel" },
  { id: "numbers", label: "Your numbers", es: "Tus números", group: "Plan" }, { id: "forecast", label: "Forecast", es: "Previsión", group: "Plan" }, { id: "funds", label: "Use of funds", es: "Uso de fondos", group: "Plan" },
  { id: "round", label: "Round & cap table", es: "Ronda y cap table", group: "Raise" }, { id: "public", label: "Public money", es: "Dinero público", group: "Raise" }, { id: "pitch", label: "Pitch & export", es: "Pitch y exportar", group: "Raise" },
  { id: "compare", label: "Benchmarks", es: "Benchmarks", group: "Compare" }, { id: "cases", label: "Real cases", es: "Casos reales", group: "Compare" },
  { id: "bob", label: "Ask Bob", es: "Pregunta a Bob" },
]

const STAGE_LABEL: Record<Stage, [string, string]> = { preseed: ["Pre-seed", "Pre-semilla"], seed: ["Seed", "Semilla"], seriesA: ["Series A", "Serie A"] }
const MONEY_LABEL: Record<Money, [string, string]> = { pre: ["Pre-revenue", "Sin ingresos"], revenue: ["Revenue, still burning", "Ingresos, aún quema"], covers: ["Covers its costs", "Cubre sus costes"] }
const SECTOR_ES: Record<string, string> = { night: "Ocio nocturno, bebidas y sobriedad", consumer: "Apps de consumo y marketplaces", health: "Salud y bienestar", fintech: "Fintech", saas: "SaaS e IA", hardware: "Hardware" }
const FOLD = 9

/** One real company as a card: letter badge, name, raise and year. Click to load it. */
function CaseCard({ k, current, onLoad, es }: { k: string; current: string; onLoad: (k: string) => void; es: boolean }) {
  const p = PRESETS[k]
  return (
    <button type="button" onClick={() => onLoad(k)} className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors hover:border-brand-blue ${current === k ? "border-brand-blue bg-sky/50" : "border-line bg-card"}`}>
      <CaseBadge name={p.inputs.name} group={p.group} />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex items-baseline justify-between gap-2"><b className="truncate font-semibold">{p.inputs.name}</b><span className="shrink-0 font-mono text-[11px] text-muted-foreground">{p.score}/8 {es ? "con fuente" : "sourced"}</span></span>
        <span className="truncate text-[13px] text-muted-foreground">{p.inputs.raise > 0 ? `${money(p.inputs.raise, CURRENCIES.find(c => c.code === p.ccy)?.sym ?? "")}` : (es ? "Sin ronda" : "No raise")} · {STAGE_LABEL[p.stage][es ? 1 : 0]} · {p.asOf?.slice(0, 4)}</span>
      </span>
    </button>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${on ? "bg-ink text-ink-fg" : "bg-soft text-muted-foreground hover:text-foreground"}`}>{children}</button>
}

/** The real-company library: the few closest to the founder first, three filters, and the rest folded away. */
function CaseGrid({ current, onLoad, me }: { current: string; onLoad: (k: string) => void; me: { industry: string; stage: Stage; inputs: Inputs; group?: Group } }) {
  const { lang } = useLang(), es = lang === "es"
  const [f, setF] = useState<Filters>(NO_FILTERS)
  const [open, setOpen] = useState(false)
  const all = Object.entries(PRESETS).filter(([, p]) => p.real)
  const filtering = f.group !== "all" || f.stage !== "all" || f.money !== "all"
  const closest = closestCases(all, me, 6, current)
  const closeKeys = new Set(closest.map(([k]) => k))
  // with no filter on, the closest ones are already shown above, so the list below is "everything else"
  const list = filterCases(all, f).filter(([k]) => filtering || !closeKeys.has(k))
  const shown = open ? list : list.slice(0, FOLD)
  const count = (patch: Partial<Filters>) => filterCases(all, { ...f, ...patch }).length
  const set = (patch: Partial<Filters>) => { setF({ ...f, ...patch }); setOpen(false) }
  const t = (en: string, sp: string) => es ? sp : en
  const head = "font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground"

  return (
    <div className="grid gap-7">
      {!filtering && (
        <section className="grid gap-3">
          <div><h3 className={head}>{t("Closest to you", "Las más parecidas a ti")}</h3>
            <p className="mt-1 text-[13px] text-muted-foreground">{t("Same sector, stage and revenue as the numbers you have open.", "Mismo sector, etapa e ingresos que los números que tienes abiertos.")}</p></div>
          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{closest.map(([k]) => <CaseCard key={k} k={k} current={current} onLoad={onLoad} es={es} />)}</div>
        </section>
      )}

      <section className="grid gap-3">
        <h3 className={head}>{filtering ? t(`${list.length} ${list.length === 1 ? "company" : "companies"} match`, `${list.length} ${list.length === 1 ? "empresa coincide" : "empresas coinciden"}`) : t(`Browse all ${all.length}`, `Ver las ${all.length}`)}</h3>
        <div className="grid gap-2 rounded-2xl bg-card p-3 ring-1 ring-inset ring-line" role="group" aria-label={t("Filter companies", "Filtrar empresas")}>
          <div className="flex flex-wrap gap-1.5"><Chip on={f.group === "all"} onClick={() => set({ group: "all" })}>{t("All sectors", "Todos los sectores")}</Chip>
            {GROUPS.map(g => { const n = count({ group: g.id }); return n ? <Chip key={g.id} on={f.group === g.id} onClick={() => set({ group: f.group === g.id ? "all" : g.id })}>{es ? SECTOR_ES[g.id] : g.label} <span className="opacity-60">{n}</span></Chip> : null })}</div>
          <div className="flex flex-wrap gap-1.5"><Chip on={f.stage === "all"} onClick={() => set({ stage: "all" })}>{t("Any stage", "Cualquier etapa")}</Chip>
            {(Object.keys(STAGE_LABEL) as Stage[]).map(s => { const n = count({ stage: s }); return n ? <Chip key={s} on={f.stage === s} onClick={() => set({ stage: f.stage === s ? "all" : s })}>{STAGE_LABEL[s][es ? 1 : 0]} <span className="opacity-60">{n}</span></Chip> : null })}
            <span className="mx-1 hidden w-px self-stretch bg-line sm:block" />
            <Chip on={f.money === "all"} onClick={() => set({ money: "all" })}>{t("Any revenue", "Cualquier ingreso")}</Chip>
            {(Object.keys(MONEY_LABEL) as Money[]).map(mo => { const n = count({ money: mo }); return n ? <Chip key={mo} on={f.money === mo} onClick={() => set({ money: f.money === mo ? "all" : mo })}>{MONEY_LABEL[mo][es ? 1 : 0]} <span className="opacity-60">{n}</span></Chip> : null })}</div>
        </div>
        {list.length ? <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{shown.map(([k]) => <CaseCard key={k} k={k} current={current} onLoad={onLoad} es={es} />)}</div>
          : <p className="text-[14px] text-muted-foreground">{t("No company matches all three. Loosen one filter.", "Ninguna empresa cumple los tres filtros. Quita uno.")} <button type="button" onClick={() => set(NO_FILTERS)} className="font-semibold text-brand-blue underline">{t("Clear filters", "Quitar filtros")}</button></p>}
        {list.length > FOLD && <button type="button" onClick={() => setOpen(!open)} className="justify-self-start rounded-full border border-input bg-card px-4 py-2 text-sm font-semibold hover:border-foreground">
          {open ? t("Show fewer", "Ver menos") : t(`Show all ${list.length}`, `Ver las ${list.length}`)}</button>}
        <p className="text-[12px] text-muted-foreground">{t("\"Covers its costs\" means gross profit (revenue times margin) paid the monthly costs at the time of the numbers.", "\"Cubre sus costes\" significa que el margen bruto (ingresos por margen) pagaba los costes mensuales en la fecha de los números.")}</p>
      </section>
    </div>
  )
}

function Answer({ q, a, why, v, badge }: { q: string; a: string; why: React.ReactNode; v?: V; badge?: string }) {
  return (
    <div className="grid gap-3 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[13px] font-medium text-muted-foreground">{q}</div>
        {v ? <Pill v={v} /> : <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold">{badge}</span>}
      </div>
      <div className="text-[clamp(19px,2.2vw,23px)] font-semibold leading-tight tracking-[-0.025em]">{a}</div>
      <More label="Why"><div className="text-sm">{why}</div></More>
    </div>
  )
}

type FixItem = { sev: V; title: string; fix: string; action?: () => void; cta?: string }

/** One ranked list: the worst problem first, and the smallest change that fixes each. All raise figures come from m.raiseMore / m.runwayExtra so they agree with the Forecast panel. */
function FixList({ m, x, mode, sized, verdicts, apply }: { m: Model; x: Inputs; mode: "know" | "size"; sized: any; verdicts: [string, V][]; apply: (p: Partial<Inputs>) => void }) {
  const s = m.sym, fx = m.fx, b = m.base
  const items: FixItem[] = []
  const goalWord = fx.goal === "milestone" ? `reach ${money(m.target, s)} MRR before you'd raise` : "become default alive"
  // if the milestone fix is already "raise X", that X also buys the runway, so don't offer a second, smaller raise
  const sizedRaise = mode === "know" && sized?.ok && x.raise < sized.raise ? sized.raise : 0
  const milestoneRaise = Math.max(sizedRaise, m.vd.growth !== "good" && m.target > 0 && !(fx.faster != null && fx.faster <= 0.2) && m.raiseMore ? m.raiseMore.total : 0)
  if (m.vd.runway !== "good" && !(m.runwayExtra != null && milestoneRaise >= x.raise + m.runwayExtra)) {
    if (m.alive) {
      items.push({ sev: "warn", title: `Default alive, but the lowest point is only ${money(b.trough.cash, s)} (month ${b.trough.month}), about ${m.troughCover.toFixed(1)} months of costs.`,
        fix: `Keep a 3-month cushion: raise ${money(Math.ceil((3 * m.costs - b.trough.cash) / 1000) * 1000, s)} more, or cut costs until the low point clears it`,
        action: () => apply({ raise: x.raise + Math.ceil((3 * m.costs - b.trough.cash) / 1000) * 1000 }), cta: "Apply" })
    } else {
      const extra = m.runwayExtra
      const cut = fx.needed && fx.cut != null ? fx.cut : null
      items.push({ sev: m.vd.runway, title: `Runway is ${m.runway} months. 18–24 is the norm: the median gap from seed to Series A is about 2 years (Carta).`,
        fix: extra != null && extra > 0 ? `Raise ${money(Math.ceil((x.raise + extra) / 1000) * 1000, s)} for 24 months of runway` : cut ? `Cut costs ${pct(cut, 0)}, to ${money(m.costs * (1 - cut), s)} a month` : "Raise more or spend less",
        action: extra != null && extra > 0 ? () => apply({ raise: Math.ceil((x.raise + extra) / 1000) * 1000 }) : cut ? () => apply(cutPatch(x, 1 - cut)) : undefined, cta: "Apply" })
    }
  }
  if (m.vd.growth !== "good" && m.target > 0) {
    const late = isFinite(b.targetHit) && b.targetHit <= b.cashOut
    const growthFix = fx.faster != null && fx.faster <= 0.2
    items.push({ sev: m.vd.growth, title: late ? `The milestone lands in month ${b.targetHit}, after you'd start raising in month ${m.raiseBy}.` : `The milestone never lands before the cash runs out.`,
      fix: growthFix ? `Grow ${pct(fx.faster!)} a month instead of ${pct(m.g)} to ${goalWord}` : m.raiseMore ? `Raise ${money(m.raiseMore.total, s)} (covers ${m.raiseMore.why})` : fx.reachable >= 1000 ? `Aim for ${money(Math.floor(fx.reachable / 1000) * 1000, s)} MRR, what you'd have by month ${m.raiseBy}` : `Change the plan: the growth this needs (${fx.faster != null ? pct(fx.faster) : "over 50%"} a month) isn't realistic`,
      action: growthFix ? () => apply({ growth: Math.ceil(fx.faster! * 1000) / 10 }) : m.raiseMore ? () => apply({ raise: m.raiseMore!.total }) : fx.reachable >= 1000 ? () => apply({ target: Math.floor(fx.reachable / 1000) * 1000 }) : undefined, cta: "Apply" })
  }
  if (m.vd.dilution !== "good" && m.raise > 0) {
    const pre25 = Math.ceil(m.raise * 3 / 10000) * 10000
    items.push({ sev: m.vd.dilution, title: `New investors get ${pct(m.pr.newInvestorPct)}. Above 25% is a lot for one round.`,
      fix: `Raise the pre-money to about ${money(pre25, s)} to sell 25%, or raise less`, action: () => apply({ pre: pre25 }), cta: "Try it" })
  }
  if (mode === "know" && sized?.ok && x.raise < sized.raise && !items.some(i => i.fix.includes(money(sized.raise, s)))) {
    items.push({ sev: "warn", title: `You're raising ${money(x.raise, s)}; reaching the milestone and closing the next round takes ${money(sized.raise, s)} with a ${pct(sized.bufferPct, 0)} buffer.`,
      fix: `Raise ${money(sized.raise, s)}, or shorten the plan`, action: () => apply({ raise: sized.raise }), cta: "Use it" })
  }
  if (m.bearBad && !items.some(i => i.sev === "bad")) {
    items.push({ sev: "warn", title: `If growth halves, the cash runs out in month ${m.sc.bear.cashOut}.`, fix: "Decide now what you'd cut in month 6 if growth is behind plan; write it into the commitments below" })
  }
  const order: Record<V, number> = { bad: 0, warn: 1, good: 2 }
  items.sort((a, c) => order[a.sev] - order[c.sev] || (c.action ? 1 : 0) - (a.action ? 1 : 0))
  if (!items.length) return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] bg-ok-soft p-5 text-ok">
      <div className="text-lg font-semibold leading-tight tracking-[-0.02em]">Ready to pitch: the numbers hold up, bear case included</div>
      <div className="flex flex-wrap gap-2">{verdicts.map(([k, v]) => <span key={k} className={`rounded-full px-3 py-1 text-xs font-bold ${TONE[v]}`}>{k}: {LABEL[v]}</span>)}</div>
    </div>
  )
  return (
    <div className="grid gap-3 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold tracking-[-0.02em]">Fix these first</h3>
        <div className="flex flex-wrap gap-2">{verdicts.map(([k, v]) => <span key={k} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TONE[v]}`}>{k}: {LABEL[v]}</span>)}</div>
      </div>
      <ol className="grid gap-2">
        {items.map((it, i) => (
          <li key={it.title} className="grid grid-cols-[28px_1fr] gap-x-3 gap-y-1 rounded-2xl bg-soft p-3.5">
            <span className={`grid size-7 place-items-center rounded-full font-mono text-[12px] font-medium ${TONE[it.sev]}`}>{i + 1}</span>
            <div className="grid gap-1.5">
              <div className="text-[15px] font-semibold leading-snug">{it.title}</div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
                <span><b className="text-foreground">Smallest fix:</b> {it.fix}</span>
                {it.action && <button type="button" onClick={it.action} className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-ink-fg">{it.cta}</button>}
              </div>
            </div>
          </li>
        ))}
      </ol>
      <More>Ranked worst first. Each fix is the smallest single change that clears that item; apply one and the list re-ranks. Growth fixes above 20% a month aren't offered, because they aren't realistic.</More>
    </div>
  )
}

function SizeCard({ m, x, onUse }: { m: Model; x: Inputs; onUse: () => void }) {
  const s = m.sym, z = m.sizing
  if (!z.ok) return (
    <div className="rounded-[18px] bg-warn-soft p-5 sm:p-6">
      <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-warn">How much to raise</div>
      <h3 className="mt-1 text-lg font-semibold tracking-[-0.02em] text-warn">{x.target <= 0 ? "Can't size it yet: set the monthly revenue the next round needs" : <>Can't size it yet: the revenue plan never reaches {money(x.target, s)} a month</>}.</h3>
      <p className="mt-1 text-[13px] text-warn">Set monthly revenue (or when it starts), a growth rate above zero, and a reachable milestone. Then the number falls out.</p>
    </div>
  )
  const dil = z.raise / (x.pre + z.raise)
  const steps: [string, string, string][] = [
    ["Milestone", `${money(x.target, s)} monthly revenue, reached in month ${z.hit} at ${pct(m.g, 0)} growth a month`, `M${z.hit}`],
    ["Next round", `plus ${x.window} months to close it, so the money must cover ${z.fundMonths} months`, `${z.fundMonths} mo`],
    ["Burn", `net spend over those months is ${money(z.burnTotal, s)}; after the ${money(x.cash, s)} you have, cash never dips below zero with`, money(z.need, s)],
    ["Buffer", `${pct(z.bufferPct, 0)} on top, because plans slip`, `+${money(z.buffer, s)}`],
  ]
  return (
    <div className="rounded-[18px] border border-brand-blue/20 bg-sky/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-brand-blue">How much to raise</div>
          <div className="mt-1 font-mono text-[clamp(30px,4vw,40px)] font-medium tracking-[-0.03em]">{money(z.raise, s)}</div>
          <div className="text-[13px] text-muted-foreground">sells about <b className="text-foreground">{pct(dil)}</b> at {money(x.pre, s)} pre-money{dil > 0.3 ? ", which is more than almost any seed round sells" : dil > 0.25 ? ", on the high side" : ", in line with the ~20% seed median"}</div>
        </div>
        <button type="button" onClick={onUse} className="rounded-full bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_hsl(229_87%_50%/.8)]">Use {money(z.raise, s)}</button>
      </div>
      <ol className="mt-4 grid gap-2">
        {steps.map(([k, t, v], i) => (
          <li key={k} className="grid grid-cols-[22px_1fr_auto] items-baseline gap-3 rounded-xl bg-white/70 px-3 py-2 text-[13px]">
            <span className="font-mono text-[11px] text-muted-foreground">{i + 1}</span>
            <span><b>{k}.</b> {t}</span>
            <span className="font-mono font-medium">{v}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted-foreground">Raise = cash to reach the milestone + time to close the next round + buffer. Everything below already runs on this number; change the inputs and it moves. Rounded up to the nearest {money(10000, s)}.</p>
    </div>
  )
}

function Working({ m }: { m: Model }) {
  const s = m.sym
  const end = Math.min(48, isFinite(m.base.cashOut) ? m.base.cashOut : 36)
  const rows = m.base.rows.slice(0, end)
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 rounded-[18px] bg-card lift p-5 sm:p-6">
      <h3 className="text-lg font-semibold tracking-[-0.02em]">Month by month</h3>
      <div className="max-h-[300px] overflow-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead className="sticky top-0 bg-card"><tr className="text-xs text-muted-foreground">
            {["Month", "Revenue", "Costs", "Net", "Cash"].map(h => <th key={h} className={`py-2 font-semibold ${h === "Month" ? "text-left" : "text-right"}`}>{h}</th>)}
          </tr></thead>
          <tbody>{rows.map((rw: any) => (
            <tr key={rw.month} className={`border-t ${rw.month === m.base.breakeven ? "bg-ok-soft" : ""} ${rw.cash < 0 ? "text-bad" : ""}`}>
              <td className="py-1.5">{rw.month}</td>
              <td className="py-1.5 text-right">{money(rw.mrr, s)}</td>
              <td className="py-1.5 text-right">{money(rw.costs, s)}</td>
              <td className={`py-1.5 text-right ${rw.net >= 0 ? "text-ok" : ""}`}>{money(rw.net, s)}</td>
              <td className="py-1.5 text-right font-semibold">{money(rw.cash, s)}</td>
            </tr>))}</tbody>
        </table>
      </div>
      <More label="Show the maths"><div className="grid gap-1 overflow-x-auto font-mono text-xs">
        <div className="font-sans">Base case. Net = revenue × {pct(m.plan.margin, 0)} gross margin − costs. Amounts in {m.ccyName}.</div>
        <div className="mt-2 font-sans text-sm font-semibold text-foreground">The round</div>
        {m.pr.trace.map((l: string, i: number) => <div key={i} className="whitespace-nowrap">{l}</div>)}
        <div className="mt-2 font-sans text-sm font-semibold text-foreground">Burn multiple</div>
        <div>{m.revStart > 0 ? "not meaningful before revenue starts" : `net burn this month ${money(m.netBurn, s)} ÷ new MRR added ${money(m.mrr * m.g, s)} = ${isFinite(m.burnMultiple) ? m.burnMultiple.toFixed(2) + "x" : "—"}`}</div>
      </div></More>
    </div>
  )
}

function SlideSection({ m, slide, check, items, onAi, isAi, extra, bare }: { m: Model; slide: Slide; check: any; items: [string, boolean][]; onAi: (s: Slide) => void; isAi: boolean; extra: OnePagerExtra; bare?: boolean }) {
  const s = m.sym
  const sample = useAI()
  const [state, setState] = useState("")
  const [busy, setBusy] = useState(false)
  const [rejected, setRejected] = useState<string | null>(null)
  const ctl = useRef<AbortController | null>(null)

  async function rewrite() {
    const facts = { company: m.name, slide_so_far: slide }
    const prompt = `Rewrite this "Use of funds" pitch-deck slide in a plain, confident founder voice. Keep its meaning.

Rules:
- Use ONLY numbers that already appear in the draft, written exactly as in the draft. Do not compute, round or invent any number. No years.
- A headline under 22 words, then exactly 4 bullets of under 28 words each. No hype words.

DRAFT:
${JSON.stringify(facts, null, 2)}

Reply with only JSON: {"headline": string, "bullets": [string, string, string, string]}`
    ctl.current = new AbortController()
    setBusy(true); setState("Bob is writing…"); setRejected(null)
    try {
      if (!sample) return
      const out = await sample.json(prompt, { signal: ctl.current.signal })
      if (!out || typeof out.headline !== "string" || !Array.isArray(out.bullets)) throw { code: "invalid_json" }
      const sl = { headline: out.headline, bullets: out.bullets.slice(0, 4).map(String) }
      const res = E.validateNumbers(slideText(sl, m), allowed(m))
      if (res.ok) { onAi(sl); setState("Rewritten by Bob.") }
      else { setRejected(`Bob's draft used ${res.bad.length} number(s) the engine didn't produce (${res.bad.map((b: any) => b.raw).join(", ")}), so it was rejected. The engine draft stays.`); setState("") }
    } catch (e: any) {
      const c = e?.code
      if (c === "not_granted") { setState("Sign in to let Bob rewrite the wording. The engine draft stays.") }
      else if (c === "cancelled") setState("")
      else if (c === "rate_limited") setState(e?.message || "Too many requests. Try again in a minute.")
      else setState("Claude couldn't finish. Try again.")
    } finally { setBusy(false) }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(slideText(slide, m)); setState("Copied.") }
    catch { const el = document.getElementById("slideBox"); if (el) { const rg = document.createRange(); rg.selectNodeContents(el); const sel = getSelection(); sel?.removeAllRanges(); sel?.addRange(rg) } setState("Selected. Press copy.") }
  }

  const ok = check.ok && !rejected
  const score = items.filter(i => i[1]).length
  return (
    <section id="slide" className={bare ? "scroll-mt-24" : "gutter scroll-mt-6 py-16 md:py-20"}>
      {!bare && <div className="kicker">Pitch & export</div>}
      <h2 className={bare ? "text-[22px] font-semibold tracking-[-0.025em]" : "mt-2.5 max-w-[22ch] text-[clamp(28px,3.4vw,42px)] font-semibold leading-[1.06] tracking-[-0.035em]"}>The slide, and a one-pager to send</h2>
      {!bare && <p className="mt-3.5 max-w-[56ch] text-muted-foreground">Both are built from the forecast and the spend plan. The AI only rewrites the words: any figure the engine didn't produce gets the draft rejected.</p>}
      <div className="mt-9 grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-3.5">
          <div id="slideBox" className="flex min-h-[clamp(300px,34vw,440px)] max-w-full flex-col gap-[clamp(8px,1.5vw,16px)] overflow-hidden rounded-[18px] border-t-[6px] border-t-brand-blue bg-card lift p-[clamp(20px,4vw,40px)] text-navy">
            <div className="flex items-center justify-between gap-3 text-[clamp(10px,1.1vw,12px)] font-semibold uppercase tracking-[0.1em] text-brand-blue"><span>{m.name} · Use of funds</span>{isAi && <span className="normal-case tracking-normal">words by Bob</span>}</div>
            <h3 className="text-[clamp(19px,2.5vw,30px)] font-bold leading-[1.12]">{slide.headline}</h3>
            <ul className="grid gap-[clamp(6px,1vw,10px)] text-[clamp(12px,1.3vw,15px)] text-foreground">
              {slide.bullets.map((b, i) => <li key={i} className="grid grid-cols-[12px_1fr] gap-2.5"><span className="mt-[0.5em] size-2 rounded-full bg-brand-blue" /><span>{b}</span></li>)}
            </ul>
            {m.raise > 0 && <>
            <div className="mt-auto flex h-2.5 gap-[3px] overflow-hidden rounded-full">
              {m.funds.rows.filter(r => r.pct > 0).map(r => <span key={r.key} className="anim-w rounded-full" style={{ width: `${r.pct}%`, background: r.color }} />)}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[clamp(10px,1.1vw,12px)] text-muted-foreground">
              {m.funds.rows.filter(r => r.pct > 0).map(r => <span key={r.key}>{r.label} {r.pct}% · {money(r.amt, s)}</span>)}
            </div></>}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {sample && <button type="button" disabled={busy} onClick={rewrite} className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-ink-fg disabled:opacity-50">Rewrite the words with Bob</button>}
            {busy && <button type="button" onClick={() => ctl.current?.abort()} className="rounded-full border border-input bg-card px-4 py-2 text-[13px] font-semibold">Stop</button>}
            <button type="button" onClick={copy} className="rounded-full border border-input bg-card px-4 py-2 text-[13px] font-semibold">Copy slide text</button>
            <span className="text-[13px] text-muted-foreground">{state || (!sample ? "Sign in to let Bob rewrite the wording." : "")}</span>
          </div>
        </div>
        <div className="grid gap-3.5">
          <div className={`flex items-start gap-3 rounded-[18px] p-4 text-sm font-medium ${ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>
            <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-current text-xs font-extrabold"><span className="text-card">{ok ? "✓" : "!"}</span></span>
            <span>{rejected ?? (check.ok ? `All ${check.checked} figures on the slide come from the engine's output. ${isAi ? "Bob wrote the words, not the maths." : "Drafted from the forecast."}` : `${check.bad.length} figure(s) didn't come from the engine: ${check.bad.map((b: any) => b.raw).join(", ")}.`)}</span>
          </div>
          <div className="rounded-[18px] bg-card lift p-5">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-[15px] font-bold">What investors look for</h4>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${score === 5 ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}>{score}/5 covered</span>
            </div>
            <ul className="mt-3 grid gap-2.5 text-sm">
              {items.map(([k, y]) => <li key={k} className="flex items-center gap-2.5"><span className={`grid size-5 place-items-center rounded-full text-[11px] font-extrabold ${y ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>{y ? "✓" : "✗"}</span>{k}</li>)}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">My own checklist of what a use-of-funds slide should answer, not an investor's score.</p>
          </div>
        </div>
      </div>
      <OnePager m={m} extra={extra} />
    </section>
  )
}

function OnePager({ m, extra }: { m: Model; extra: OnePagerExtra }) {
  const plan = usePlan()
  const [msg, setMsg] = useState("")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [doc, setDoc] = useState<{ key: string; body: string; file: string; text: string } | null>(null)
  // the one-pager's body font, fetched only when someone opens the preview
  useEffect(() => { if (open) void import("@fontsource-variable/manrope/wght.css") }, [open])
  const file = `${m.name.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-") || "startup"}-round-summary.html`
  const key = JSON.stringify([m.inputs, m.region, m.ccy, extra])
  /** The one-pager for the current numbers: built on the server for Pro users, fetched again only when something changed. */
  async function get() {
    if (doc?.key === key) return doc
    setBusy(true)
    const r = await onePager(m, extra)
    setBusy(false)
    if (!r.ok) { setMsg(r.error); return null }
    const d = { key, ...r.data }
    setDoc(d)
    return d
  }
  useEffect(() => { if (open && doc?.key !== key) void get() }, [open, key])   // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    const d = await get(); if (!d) return
    const said = await saveFile(file, d.file, "text/html")
    setMsg(/^(Saved|Downloaded)/.test(said) ? `${said} Open it in a browser and print to PDF if you need one.` : said)
  }
  async function copy() {
    const d = await get(); if (!d) return
    try { await navigator.clipboard.writeText(d.text); setMsg("Summary copied as text.") }
    catch { setOpen(true); setMsg("Copying isn't allowed here; the one-pager is open below to select.") }
  }
  if (!plan.features.onePager) return <div className="mt-10"><Locked feature="onePager" title="Investor one-pager" /></div>
  return (
    <div className="mt-10 grid gap-4 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-[-0.02em]">One-pager</h3>
          <p className="mt-1 max-w-[60ch] text-[13px] text-muted-foreground">Round, use of funds, cash path, milestone and commitments on one page, with where each input came from. For an investor email or a data room.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="rounded-full border border-input bg-card px-4 py-2 text-[13px] font-semibold">{open ? "Hide preview" : "Preview"}</button>
          <button type="button" onClick={save} disabled={busy} className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-ink-fg disabled:opacity-50">{busy ? "Building…" : "Download (.html)"}</button>
          <button type="button" onClick={copy} disabled={busy} className="rounded-full border border-input bg-card px-4 py-2 text-[13px] font-semibold disabled:opacity-50">Copy as text</button>
        </div>
      </div>
      {msg && <p className="text-[13px] text-muted-foreground" role="status">{msg}</p>}
      {open && doc && (
        <div className="max-w-full overflow-x-auto rounded-xl border border-line">
          <style>{VL_CSS}</style>
          <div className="min-w-[340px]" dangerouslySetInnerHTML={{ __html: doc.body }} />
        </div>
      )}
    </div>
  )
}


