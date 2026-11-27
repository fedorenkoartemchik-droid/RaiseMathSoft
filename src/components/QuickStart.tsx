// The 60-second start: three plain questions, an answer, then the full tool with everything filled in.
// Anything the founder didn't answer gets a sensible default, tagged Est. with the reason, so nothing is hidden.
import { useEffect, useRef, useState } from "react"
import { money } from "@/lib/format"
import { moneyChars, needsRawText, parseMoney } from "@/lib/parse-input"
import { simulate, sizeRaise } from "@/lib/forecast"
import { makePlan, PRESETS, type Inputs } from "@/lib/model"

export const openQuickStart = () => window.dispatchEvent(new Event("rm:quickstart"))

type Est = Partial<Record<keyof Inputs, string>>
export type QuickResult = { x: Inputs; you: (keyof Inputs)[]; est: Est }

const CCY = [{ code: "EUR", sym: "€" }, { code: "GBP", sym: "£" }, { code: "USD", sym: "$" }]
const withCommas = (d: string) => (d === "" ? "" : Number(d).toLocaleString("en-GB"))

function Money({ id, label, hint, value, onChange, sym }: { id: string; label: string; hint?: string; value: number; onChange: (v: number) => void; sym: string }) {
  const [t, setT] = useState(value ? withCommas(String(value)) : "")
  return (
    <label htmlFor={id} className="grid gap-1.5">
      <span className="text-[15px] font-semibold">{label}</span>
      {hint && <span className="-mt-1 text-[13px] text-muted-foreground">{hint}</span>}
      <span className="flex min-h-[56px] items-center rounded-2xl border border-line bg-soft px-4 focus-within:border-brand-blue focus-within:bg-card">
        <span className="text-[20px] text-muted-foreground">{sym}</span>
        <input id={id} inputMode="numeric" value={t} placeholder="0" autoComplete="off"
          onChange={e => { const typed = moneyChars(e.target.value), n = parseMoney(typed); setT(needsRawText(typed) ? typed : typed.replace(/\D/g, "") ? withCommas(String(n)) : ""); onChange(n) }}
          onBlur={() => { if (needsRawText(t)) setT(t.replace(/\D/g, "") ? withCommas(String(parseMoney(t))) : "") }}
          className="w-full min-w-0 bg-transparent px-2 py-2 text-[24px] font-semibold tracking-[-0.02em] tabular-nums outline-none" />
      </span>
    </label>
  )
}

function Chips<T extends string | number>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T | null; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-2">
      <span className="text-[15px] font-semibold">{label}</span>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map(([v, l]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
            className={`rounded-full border px-4 py-2 text-[14px] font-semibold ${value === v ? "border-brand-blue bg-brand-blue text-white" : "border-line bg-card hover:border-brand-blue"}`}>{l}</button>
        ))}
      </div>
    </div>
  )
}

export function QuickStart({ onDone }: { onDone: (r: QuickResult, ccy: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [name, setName] = useState("")
  const [ccy, setCcy] = useState("EUR")
  const [costs, setCosts] = useState(0)
  const [mrr, setMrr] = useState(0)
  const [growth, setGrowth] = useState<number | null>(null)
  const [startIn, setStartIn] = useState<number | null>(null)
  const [cash, setCash] = useState(0)
  const [raiseMode, setRaiseMode] = useState<"know" | "tell" | null>(null)
  const [raise, setRaise] = useState(0)
  const sym = CCY.find(c => c.code === ccy)!.sym

  useEffect(() => { const on = () => { setOpen(true); setStep(0) }; window.addEventListener("rm:quickstart", on); return () => window.removeEventListener("rm:quickstart", on) }, [])
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])

  // build the inputs from the answers; defaults are written down, not hidden
  const build = (): QuickResult => {
    const est: Est = {}, you: (keyof Inputs)[] = ["name", "costs", "mrr", "cash"]
    const earning = mrr > 0
    const g = growth ?? 10
    if (growth == null) est.growth = "not answered; 10% a month is a solid early pace"
    else you.push("growth")
    const margin = 75; est.margin = "typical for software; change it if you sell physical goods"
    const target = Math.max(5000, Math.round(costs / (margin / 100) / 1000) * 1000)
    est.target = "the revenue that covers today's costs: a milestone most next-round investors understand"
    const x: Inputs = {
      ...PRESETS.blckout.inputs,
      name: name.trim() || "My startup",
      blurb: "Your numbers from the 60-second start. Anything tagged Est. is a default: replace it when you know better.",
      costs, mrr, cash, growth: g, margin, target, costGrowth: 3, window: 6, pool: 10, buffer: 20,
      revStart: earning ? 0 : startIn ?? 6, revStartMrr: earning ? 0 : Math.max(500, Math.round(costs * 0.1 / 100) * 100),
      raise: 0, pre: 0, inst: "none", iamt: 0, items: [], usePlan: false, s1: 50, s2: 35,
    }
    est.costGrowth = "costs usually rise 2–5% a month after a raise"
    est.window = "closing a round usually takes 3–6 months"
    est.pool = "standard option pool"
    if (!earning) {
      if (startIn == null) est.revStart = "not answered; assumes the first paying users in 6 months"; else you.push("revStart")
      est.revStartMrr = "assumes the first paid month brings in about 10% of monthly costs"
    }
    let r = raise
    if (raiseMode === "tell" || !r) {
      const z = sizeRaise({ ...makePlan(x), raise: 0 }, 0.2)
      r = z.ok ? z.raise : Math.ceil(costs * 18 / 10000) * 10000
      est.raise = z.ok ? "sized by the tool: reaches the milestone, covers the time to close, plus a 20% buffer" : "the milestone isn't reachable at this growth, so this covers 18 months of costs"
    } else you.push("raise")
    x.raise = r
    x.pre = Math.max(250000, Math.round(r * 4 / 10000) * 10000)
    est.pre = "assumes you sell about 20% of the company, near the seed median (Carta)"
    return { x, you, est }
  }
  const preview = (() => {
    if (!costs) return null
    const q = build(), run = simulate({ ...makePlan(q.x), horizon: 120 })
    return { raise: q.x.raise, runway: isFinite(run.cashOut) ? run.cashOut - 1 : Infinity, alive: run.defaultAlive, raiseBy: run.raiseBy, sized: !!q.est.raise }
  })()
  const steps = ["Spend", "Revenue", "Raise"]
  const can = step === 0 ? costs > 0 : step === 1 ? (mrr > 0 ? growth != null : startIn != null) : raiseMode === "tell" || raise > 0
  const finish = () => { onDone(build(), ccy); setOpen(false) }

  return (
    <dialog ref={ref} onClose={() => setOpen(false)} aria-labelledby="qs-title"
      className="w-[min(560px,calc(100vw-24px))] rounded-[24px] border border-line bg-card p-0 text-foreground shadow-[0_40px_100px_-30px_hsl(230_34%_11%/.5)] backdrop:bg-navy/30 backdrop:backdrop-blur-sm">
      <form onSubmit={e => { e.preventDefault(); if (!can) return; step < 3 ? setStep(step + 1) : finish() }} className="grid gap-6 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2" aria-label={`Step ${Math.min(step, 2) + 1} of 3`}>
            {steps.map((s, i) => <span key={s} className={`h-1.5 rounded-full transition-all ${i < step || step === 3 ? "w-8 bg-brand-blue" : i === step ? "w-8 bg-brand-blue/50" : "w-4 bg-line"}`} />)}
            <span className="ml-2 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{step < 3 ? `${step + 1} of 3 · ${steps[step]}` : "Your answer"}</span>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-full px-2 text-[18px] text-muted-foreground hover:text-foreground">✕</button>
        </div>

        {step === 0 && <div className="grid gap-5">
          <h2 id="qs-title" className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">What do you spend each month?</h2>
          <label className="grid gap-1.5"><span className="text-[15px] font-semibold">Startup name</span>
            <input value={name} onChange={e => setName(e.target.value.slice(0, 60))} placeholder="e.g. BLCKOUT" className="min-h-[48px] rounded-2xl border border-line bg-soft px-4 text-[16px] outline-none focus:border-brand-blue focus:bg-card" /></label>
          <Chips label="Currency" options={CCY.map(c => [c.code, `${c.sym} ${c.code}`] as [string, string])} value={ccy} onChange={setCcy} />
          <Money id="qs-costs" sym={sym} label="Monthly spend" hint="Everything: salaries, freelancers, tools, marketing, rent." value={costs} onChange={setCosts} />
          <Money id="qs-cash" sym={sym} label="Cash in the bank today" value={cash} onChange={setCash} />
        </div>}

        {step === 1 && <div className="grid gap-5">
          <h2 id="qs-title" className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">What do you earn?</h2>
          <Money id="qs-mrr" sym={sym} label="Revenue per month today" hint="Put 0 if you aren't charging yet." value={mrr} onChange={v => { setMrr(v) }} />
          {mrr > 0
            ? <Chips label="How fast is it growing each month?" options={[[3, "~3%"], [5, "~5%"], [10, "~10%"], [15, "~15%"], [25, "25%+"]]} value={growth} onChange={setGrowth} />
            : <Chips label="When do you expect your first paying users?" options={[[3, "In 3 months"], [6, "In 6 months"], [9, "In 9 months"], [12, "In a year"]]} value={startIn} onChange={setStartIn} />}
        </div>}

        {step === 2 && <div className="grid gap-5">
          <h2 id="qs-title" className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">How much do you want to raise?</h2>
          <Chips label="Do you have a number?" options={[["know", "Yes, I have a number"], ["tell", "Tell me what I need"]]} value={raiseMode} onChange={v => setRaiseMode(v)} />
          {raiseMode === "know" && <Money id="qs-raise" sym={sym} label="Amount you want to raise" value={raise} onChange={setRaise} />}
          {raiseMode === "tell" && <p className="rounded-2xl bg-sky/60 px-4 py-3 text-[14px]">We'll size it: enough to reach revenue that covers your costs, plus six months to close the next round and a 20% buffer.</p>}
        </div>}

        {step === 3 && preview && <div className="grid gap-4">
          <h2 id="qs-title" className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">{preview.sized ? `You need about ${money(preview.raise, sym)}.` : preview.alive ? "You don't run out of cash." : `${money(preview.raise, sym)} buys you ${preview.runway} months.`}</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {[[money(preview.raise, sym), preview.sized ? "Suggested raise" : "Your raise"], [preview.alive ? "∞" : String(preview.runway), "Months of runway"], [preview.alive ? "Optional" : `Month ${preview.raiseBy}`, "Start the next raise"]].map(([v, l]) => (
              <div key={l} className="rounded-2xl border border-line px-3 py-3"><div className="text-[20px] font-semibold leading-tight tracking-[-0.03em]">{v}</div><div className="text-[12px] text-muted-foreground">{l}</div></div>
            ))}
          </div>
          <p className="text-[14px] text-muted-foreground">{!preview.alive && preview.runway < 18 ? "That's short: most companies need 18–24 months between rounds. The full tool shows the smallest fixes." : "The full tool has the month-by-month forecast, the fixes and a one-pager to send."} Anything we assumed is tagged <span className="rounded-md bg-warn-soft px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-warn">Est.</span> so you can change it.</p>
        </div>}

        <div className="flex items-center justify-between gap-3">
          {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} className="rounded-full px-4 py-2.5 text-[14px] font-semibold text-muted-foreground hover:text-foreground">Back</button> : <span className="text-[13px] text-muted-foreground">About 60 seconds. Nothing is stored.</span>}
          <button type="submit" disabled={!can} className="min-h-[48px] rounded-full bg-brand-blue px-6 text-[15px] font-semibold text-white disabled:opacity-40">{step < 2 ? "Next" : step === 2 ? "See my answer" : "Open the full plan →"}</button>
        </div>
      </form>
    </dialog>
  )
}
