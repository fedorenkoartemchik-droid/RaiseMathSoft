// What the signed-in user has paid for, and the calls that need it. The server decides (GET /api/billing/me, from
// Polar's webhooks); this only mirrors its answer so screens can show a lock instead of a broken button. Paid data and
// files come from the server, which checks the plan again on every request:
//   GET  /api/benchmarks   the Spanish company benchmarks (Pro)
//   POST /api/exports      the cash-flow workbook and the investor one-pager (Pro)
// In the single-file demo (__DEMO__) there is no server, so everything is unlocked and built in the page.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useAuth } from "@/lib/auth"
import type { Model } from "@/lib/model"
import type { SheetSpec } from "@/lib/workbook"
import type { OnePagerExtra } from "@/lib/onepager"
import type { SpainData } from "@/lib/spain"

export type Feature = "scenarios" | "benchmarks" | "exports" | "onePager" | "lessons"
export type Product = "pro_month" | "pro_year" | "cohort"
export type PlanInfo = {
  status: "loading" | "ready"
  plan: "free" | "pro"
  source: "subscription" | "cohort" | null
  periodEnd: string | null
  cancelAtPeriodEnd: boolean
  cohortName: string | null
  features: Record<Feature, boolean>
  cohort: { seats: number; months: number }
  owned: { name: string; joinCode: string; seats: number; used: number; expiresAt: string }[]   // cohorts this user bought
  demo: boolean
}

const NONE: Record<Feature, boolean> = { scenarios: false, benchmarks: false, exports: false, onePager: false, lessons: false }
const ALL: Record<Feature, boolean> = { scenarios: true, benchmarks: true, exports: true, onePager: true, lessons: true }
const FREE: PlanInfo = { status: "ready", plan: "free", source: null, periodEnd: null, cancelAtPeriodEnd: false, cohortName: null, features: NONE, cohort: { seats: 20, months: 6 }, owned: [], demo: false }
const DEMO: PlanInfo = { ...FREE, plan: "pro", features: ALL, demo: true }

type PlanCtx = PlanInfo & { refresh: () => void }
const Ctx = createContext<PlanCtx | null>(null)

/** Opens the plans dialog from anywhere (src/components/Upgrade.tsx listens). */
export const openUpgrade = (why?: Feature) => window.dispatchEvent(new CustomEvent("rm:upgrade", { detail: why }))

// --- first-touch attribution: where this visitor came from, sent once after they sign in -------------------------
const ATTR_KEY = "rm:attribution"
function captureAttribution() {
  try {
    const q = new URLSearchParams(window.location.search)
    const pick = { source: q.get("utm_source"), medium: q.get("utm_medium"), campaign: q.get("utm_campaign"), ref: q.get("ref") }
    if (!Object.values(pick).some(Boolean) || localStorage.getItem(ATTR_KEY)) return
    localStorage.setItem(ATTR_KEY, JSON.stringify({ ...pick, firstSeen: new Date().toISOString(), sent: false }))
  } catch { /* storage blocked: attribution is optional */ }
}
async function sendAttribution() {
  try {
    const a = JSON.parse(localStorage.getItem(ATTR_KEY) ?? "null")
    if (!a || a.sent) return
    const r = await fetch("/api/billing/attribution", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(a) })
    if (r.ok) localStorage.setItem(ATTR_KEY, JSON.stringify({ ...a, sent: true }))
  } catch { /* try again next sign-in */ }
}

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const auth = useAuth()
  const [info, setInfo] = useState<PlanInfo>(__DEMO__ ? DEMO : { ...FREE, status: auth.signedIn ? "loading" : "ready" })
  const seq = useRef(0)

  const load = useCallback(async (): Promise<PlanInfo | null> => {
    if (__DEMO__) return DEMO
    if (!auth.signedIn) { setInfo(FREE); return FREE }
    const n = ++seq.current
    try {
      const r = await fetch("/api/billing/me")
      if (r.status === 401) { auth.sessionLost(); return null }
      if (!r.ok) return null
      const j = await r.json()
      const next: PlanInfo = { ...FREE, ...j, status: "ready", demo: false }
      if (n === seq.current) setInfo(next)
      return next
    } catch { return null }
  }, [auth.signedIn])   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { captureAttribution() }, [])
  useEffect(() => { void load(); if (auth.signedIn) void sendAttribution() }, [load, auth.signedIn])

  // back from checkout: the webhook can take a few seconds, so look again until Pro shows up (or give up after ~30 s)
  useEffect(() => {
    if (__DEMO__ || !auth.signedIn) return
    const q = new URLSearchParams(window.location.search)
    if (q.get("checkout") !== "done") return
    let tries = 0, stop = false
    const tick = async () => {
      const p = await load()
      if (stop) return
      if (p?.plan === "pro" || ++tries >= 15) {
        q.delete("checkout")
        const qs = q.toString()
        history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash)
        return
      }
      setTimeout(tick, 2000)
    }
    void tick()
    return () => { stop = true }
  }, [auth.signedIn, load])

  const value = useMemo<PlanCtx>(() => ({ ...info, refresh: () => void load() }), [info, load])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePlan(): PlanCtx {
  const p = useContext(Ctx)
  if (!p) throw new Error("usePlan outside PlanProvider")
  return p
}

// --- calls --------------------------------------------------------------------------------------------------------
type Result<T> = { ok: true; data: T } | { ok: false; status: number; error: string }
async function call<T>(url: string, init?: RequestInit): Promise<Result<T>> {
  let r: Response
  try { r = await fetch(url, init) } catch { return { ok: false, status: 0, error: "Couldn't reach the server. Check your connection and try again." } }
  const j = await r.json().catch(() => ({}))
  return r.ok ? { ok: true, data: j as T } : { ok: false, status: r.status, error: (j as { error?: string }).error ?? "Something went wrong. Try again." }
}
const postJSON = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })

/** Sends the browser to Polar's checkout. Returns an error message, or null once the page is on its way. */
export async function startCheckout(product: Product, cohortName?: string): Promise<string | null> {
  const r = await call<{ url: string }>("/api/billing/checkout", postJSON({ product, cohortName }))
  if (!r.ok) return r.error
  window.location.assign(r.data.url)
  return null
}

/** Opens Polar's customer portal (card, plan, cancel, invoices). */
export async function openPortal(): Promise<string | null> {
  const r = await call<{ url: string }>("/api/billing/portal", postJSON({}))
  if (!r.ok) return r.error
  window.location.assign(r.data.url)
  return null
}

/** Joins an accelerator cohort with its code. */
export async function redeemCode(code: string): Promise<Result<{ message: string }>> {
  return call("/api/billing/redeem", postJSON({ code }))
}

// --- paid data ----------------------------------------------------------------------------------------------------
export type Gated<T> = { status: "ready"; data: T } | { status: "loading" | "locked" | "signin" | "error"; error?: string }
let spainCache: Promise<SpainData> | null = null

/** The Spanish benchmarks: fetched once per page for Pro users; "locked" or "signin" for everyone else. */
export function useSpainData(): Gated<SpainData> {
  const plan = usePlan()
  const auth = useAuth()
  const [state, setState] = useState<Gated<SpainData>>({ status: "loading" })
  const allowed = plan.features.benchmarks
  useEffect(() => {
    let alive = true
    if (__DEMO__) {
      import("@/lib/spain-data").then(m => { if (alive) setState({ status: "ready", data: m.SPAIN_SECTORS }) })
      return () => { alive = false }
    }
    if (!auth.signedIn) { setState({ status: "signin" }); return }
    if (plan.status === "loading") { setState({ status: "loading" }); return }
    if (!allowed) { setState({ status: "locked" }); return }
    spainCache ??= fetch("/api/benchmarks").then(async r => {
      if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({})))?.error ?? "Couldn't load the benchmarks."), { status: r.status })
      return ((await r.json()) as { spain: SpainData }).spain
    })
    spainCache.then(
      data => { if (alive) setState({ status: "ready", data }) },
      (e: Error & { status?: number }) => { spainCache = null; if (alive) setState({ status: e.status === 402 ? "locked" : "error", error: e.message }) },
    )
    return () => { alive = false }
  }, [auth.signedIn, plan.status, allowed])
  return state
}

// --- exports ------------------------------------------------------------------------------------------------------
const payload = (m: Model) => ({ inputs: m.inputs, region: m.region, ccy: m.ccy, crowd: m.leadKind === "crowd" })
export type OnePagerOut = { body: string; file: string; text: string }

/** The cash-flow workbook's sheets, built on the server (or in the page, in the demo). */
export async function workbookSheets(m: Model): Promise<Result<{ sheets: SheetSpec[]; company: string; currency: string }>> {
  if (__DEMO__) {
    const { cashFlowWorkbook } = await import("@/lib/workbook")
    return { ok: true, data: { sheets: cashFlowWorkbook(m), company: m.name, currency: m.ccyName } }
  }
  return call("/api/exports", postJSON({ kind: "workbook", ...payload(m) }))
}

/** The investor one-pager, built on the server (or in the page, in the demo). */
export async function onePager(m: Model, extra: OnePagerExtra): Promise<Result<OnePagerOut>> {
  if (__DEMO__) {
    const o = await import("@/lib/onepager")
    return { ok: true, data: { body: o.onePagerBody(m, extra), file: o.onePagerFile(m, extra), text: o.onePagerText(m, extra) } }
  }
  return call("/api/exports", postJSON({ kind: "onepager", ...payload(m), extra }))
}
