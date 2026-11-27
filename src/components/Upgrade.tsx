// The paywall pieces: the plans dialog (opened from anywhere with openUpgrade()), the lock card that stands in for a
// Pro feature, and the billing lines in the account menu. Prices are shown as set in Polar; the server checks the plan
// again on every paid request, so these are only signposts.
import { useLang } from "@/lib/i18n"
import { useEffect, useState } from "react"
import { useAuth, openSignIn } from "@/lib/auth"
import { openPortal, openUpgrade, redeemCode, startCheckout, usePlan, type Feature, type Product } from "@/lib/paid"

/** Prices as configured in Polar (sandbox and live). Change both together. VAT is added at checkout where it applies. */
export const PRICES = { month: 19, year: 149, cohort: 490 } as const

const WHY: Record<Feature, string> = {
  scenarios: "Bear and bull cases show how wrong you can be and still survive.",
  benchmarks: "Spanish companies of your sector and age, plus European and US round medians.",
  exports: "The cash-flow workbook with live formulas, in the Raise Maths look.",
  onePager: "One page an investor reads in two minutes.",
  lessons: "Every Learn lesson, each worked on your own numbers and checked against real companies.",
}
const WHY_ES: Record<Feature, string> = {
  scenarios: "Los escenarios pesimista y optimista te enseñan cuánto puedes equivocarte y aun así sobrevivir.",
  benchmarks: "Empresas españolas de tu sector y edad, más las medianas de rondas en Europa y EE. UU.",
  exports: "El libro de Excel de caja con fórmulas vivas, con el estilo de Raise Maths.",
  onePager: "Una página que un inversor lee en dos minutos, con cada número citado.",
  lessons: "Todas las lecciones de Aprende, cada una con tus propios números y contrastada con empresas reales.",
}
export const PRO_LIST = ["Bear, base and bull forecasts", "Benchmarks: 6,483 Spanish companies, EU and US rounds", "Excel workbook with live formulas", "Investor one-pager", "Bob: 40 questions a day (free: 10)"]

export function Locked({ feature, title, body, compact }: { feature: Feature; title?: string; body?: string; compact?: boolean }) {
  const { signedIn, enabled } = useAuth()
  const { es, t } = useLang()
  const ask = () => (enabled && !signedIn ? openSignIn() : openUpgrade(feature))
  return (
    <div className={`grid gap-3 rounded-[22px] border border-dashed border-brand-blue/40 bg-sky/40 ${compact ? "p-4" : "p-5 sm:p-6"}`}>
      <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-brand-blue">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
        Pro
      </span>
      {title && <b className="text-[18px] font-semibold tracking-[-0.02em]">{title}</b>}
      <p className="max-w-[56ch] text-[14px] leading-relaxed text-muted-foreground">{body ?? (es ? WHY_ES : WHY)[feature]}</p>
      <button type="button" onClick={ask} className="rm-cta justify-self-start rounded-full bg-brand-blue px-4 py-2 text-[14px] font-semibold text-white">
        {enabled && !signedIn ? t("Sign in to unlock", "Inicia sesión para desbloquear") : t(`Unlock with Pro · €${PRICES.month}/month`, `Desbloquear con Pro · ${PRICES.month} €/mes`)}
      </button>
    </div>
  )
}

export function UpgradeDialog() {
  const [open, setOpen] = useState(false)
  const [why, setWhy] = useState<Feature | null>(null)
  const [busy, setBusy] = useState<Product | "code" | null>(null)
  const [msg, setMsg] = useState("")
  const [cohortName, setCohortName] = useState("")
  const [code, setCode] = useState("")
  const plan = usePlan()
  const { signedIn, enabled } = useAuth()

  useEffect(() => {
    const on = (e: Event) => { setWhy((e as CustomEvent<Feature | undefined>).detail ?? null); setMsg(""); setOpen(true) }
    window.addEventListener("rm:upgrade", on)
    return () => window.removeEventListener("rm:upgrade", on)
  }, [])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [open])
  if (!open) return null

  const buy = async (p: Product) => {
    if (enabled && !signedIn) { setOpen(false); openSignIn(); return }
    setBusy(p); setMsg("")
    const err = await startCheckout(p, p === "cohort" ? cohortName : undefined)
    if (err) { setMsg(err); setBusy(null) }
  }
  const join = async () => {
    if (enabled && !signedIn) { setOpen(false); openSignIn(); return }
    setBusy("code"); setMsg("")
    const r = await redeemCode(code)
    setBusy(null)
    setMsg(r.ok ? r.data.message : r.error)
    if (r.ok) plan.refresh()
  }
  const isPro = plan.plan === "pro"

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-navy/40 p-3 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false) }}>
      <div role="dialog" aria-modal="true" aria-labelledby="up-title" className="rm-menu grid w-full max-w-[880px] gap-4 rounded-[28px] bg-card p-5 shadow-[0_40px_80px_-30px_hsl(230_34%_11%/.5)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-1">
            <h2 id="up-title" className="text-[clamp(30px,4vw,44px)] font-bold leading-none tracking-[-0.04em]">{isPro ? "You're on Pro" : "Raise with the full picture"}</h2>
            {why && !isPro && <p className="text-[15px] text-muted-foreground">{WHY[why]}</p>}
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-soft">✕</button>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-3">
          <div className="grid content-start gap-2 rounded-[22px] border border-line p-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">Free</span>
            <b className="text-[30px] font-semibold tracking-[-0.03em]">€0</b>
            <ul className="m-0 grid list-none gap-1.5 p-0 text-[14px] text-muted-foreground">
              <li>Your numbers and the base-case forecast</li><li>Round and cap table</li><li>Bob: 10 questions a day</li><li>54 real-company cases</li>
            </ul>
          </div>
          <div className="grid content-start gap-2 rounded-[22px] border-2 border-brand-blue p-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-brand-blue">Pro</span>
            <b className="text-[30px] font-semibold tracking-[-0.03em]">€{PRICES.month}<span className="text-[15px] font-medium text-muted-foreground"> /month</span></b>
            <span className="text-[13px] text-muted-foreground">or €{PRICES.year} a year (save {Math.round((1 - PRICES.year / (PRICES.month * 12)) * 100)}%)</span>
            <ul className="m-0 grid list-none gap-1.5 p-0 text-[14px]">{PRO_LIST.map(t => <li key={t}>✓ {t}</li>)}</ul>
            {isPro ? <p className="text-[14px] font-semibold text-ok">{plan.source === "cohort" ? `Included through ${plan.cohortName ?? "your cohort"}.` : "Active."}</p> : (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" disabled={!!busy} onClick={() => buy("pro_month")} className="rm-cta rounded-full bg-brand-blue px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60">{busy === "pro_month" ? "Opening…" : "Monthly"}</button>
                <button type="button" disabled={!!busy} onClick={() => buy("pro_year")} className="rounded-full border border-brand-blue px-4 py-2.5 text-[14px] font-semibold text-brand-blue disabled:opacity-60">{busy === "pro_year" ? "Opening…" : "Yearly"}</button>
              </div>
            )}
          </div>
          <div className="grid content-start gap-2 rounded-[22px] bg-navy p-5 text-white">
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-white/70">For accelerators</span>
            <b className="text-[30px] font-semibold tracking-[-0.03em]">€{PRICES.cohort}<span className="text-[15px] font-medium text-white/70"> /cohort</span></b>
            <span className="text-[13px] text-white/80">Pro for {plan.cohort.seats} founders for {plan.cohort.months} months. One invoice; founders join with a code.</span>
            <label className="mt-1 grid gap-1 text-[13px] text-white/80">Programme or cohort name
              <input value={cohortName} onChange={e => setCohortName(e.target.value.slice(0, 80))} placeholder="e.g. Spring 2027 cohort" className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-[14px] text-white placeholder:text-white/40" />
            </label>
            <button type="button" disabled={!!busy} onClick={() => buy("cohort")} className="mt-1 justify-self-start rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-navy disabled:opacity-60">{busy === "cohort" ? "Opening…" : "Buy cohort seats"}</button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
          <label className="grid gap-1 text-[13px] text-muted-foreground">Got a cohort code from your programme?
            <input value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10))} placeholder="10 letters and numbers" className="w-[220px] rounded-xl border border-line bg-soft px-3 py-2 font-mono text-[14px] text-foreground" />
          </label>
          <button type="button" disabled={code.length !== 10 || !!busy} onClick={join} className="rounded-full border border-line px-4 py-2 text-[14px] font-semibold disabled:opacity-50">{busy === "code" ? "Checking…" : "Join cohort"}</button>
          <span className="ml-auto text-[12px] text-muted-foreground">Payments by Polar, our merchant of record. Cancel any time from your account.</span>
        </div>
        {msg && <p role="status" className="text-[14px] font-medium">{msg}</p>}
      </div>
    </div>
  )
}

/** The billing lines inside the account menu. */
export function BillingMenuItems({ onDone }: { onDone: () => void }) {
  const plan = usePlan()
  const [msg, setMsg] = useState("")
  if (plan.demo) return null
  const label = plan.plan === "pro"
    ? plan.source === "cohort" ? `Pro via ${plan.cohortName ?? "cohort"}` : plan.cancelAtPeriodEnd && plan.periodEnd ? `Pro until ${new Date(plan.periodEnd).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Pro"
    : "Free plan"
  return (
    <>
      <div className="flex items-center justify-between px-3 py-1.5 text-[13px]"><span className="text-muted-foreground">Plan</span><b>{label}</b></div>
      {plan.plan === "free" && <button type="button" onClick={() => { onDone(); openUpgrade() }} className="rounded-xl px-3 py-2 text-left font-semibold text-brand-blue hover:bg-sky">Upgrade to Pro</button>}
      {plan.source !== "cohort" && <button type="button" onClick={async () => { const e = await openPortal(); if (e) setMsg(e) }} className="rounded-xl px-3 py-2 text-left hover:bg-soft">Billing and invoices</button>}
      {plan.owned.map(c => (
        <div key={c.joinCode} className="mx-1 grid gap-1 rounded-xl bg-soft px-3 py-2 text-[12px]">
          <b className="text-[13px]">{c.name}</b>
          <span className="text-muted-foreground">Join code for your founders</span>
          <code className="select-all font-mono text-[15px] font-semibold tracking-[0.12em]">{c.joinCode}</code>
          <span className="text-muted-foreground">{c.used} of {c.seats} seats taken · until {new Date(c.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
        </div>
      ))}
      {msg && <span className="px-3 text-[12px] text-muted-foreground">{msg}</span>}
    </>
  )
}
