import { useEffect, useMemo, useRef, useState } from "react"
import { SHOW_SOURCES } from "@/lib/display"
import { CASES, CASE_BENCH, CASE_BENCH_RAW } from "@/lib/cases"
import { findCases } from "@/lib/case-search"
import { simulate } from "@/lib/forecast"
import type { Model, Inputs } from "@/lib/model"
import { answer, QUICK, type BobAnswer } from "@/lib/bob"
import { BobMark } from "@/components/BobMark"
import { useAI } from "@/lib/ai"
import { openSignIn } from "@/components/SignIn"

type Turn = { role: "user" | "assistant"; content: string; local?: BobAnswer }
type Proposal = { patch: Partial<Inputs>; summary: string }

/** Very small markdown: paragraphs, "- " bullets, **bold**, [text](url). */
function Rich({ text }: { text: string }) {
  const blocks = text.trim().split(/\n{2,}/)
  const inline = (s: string, k: number) => {
    const parts: React.ReactNode[] = []
    const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
    let last = 0, mt: RegExpExecArray | null, i = 0
    while ((mt = re.exec(s))) {
      if (mt.index > last) parts.push(s.slice(last, mt.index))
      if (mt[1]) parts.push(<b key={`${k}-${i++}`}>{mt[1]}</b>)
      else parts.push(<a key={`${k}-${i++}`} href={mt[3]} target="_blank" rel="noopener" className="underline underline-offset-2">{mt[2]}</a>)
      last = re.lastIndex
    }
    if (last < s.length) parts.push(s.slice(last))
    return parts
  }
  return <div className="grid gap-2.5">{blocks.map((b, bi) => {
    const lines = b.split("\n")
    if (lines.length >= 2 && lines.every(l => /^\s*\|.*\|\s*$/.test(l))) {
      const rows = lines.filter(l => !/^\s*\|[\s:|-]+\|\s*$/.test(l)).map(l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()))
      const [head, ...body] = rows
      const tone = (c: string) => /^(strong|yes|now|good|fits|on track)/i.test(c) ? "text-ok font-semibold" : /^(weak|poor|no\b|not yet|later|avoid|off)/i.test(c) ? "text-bad font-semibold" : /^(conditional|maybe|partial|tight|potential)/i.test(c) ? "text-warn font-semibold" : ""
      return <div key={bi} className="-mx-1 overflow-x-auto"><table className="w-full min-w-[420px] border-collapse text-[13px]">
        <thead><tr>{head.map((h, i) => <th key={i} className="border-b py-1.5 pr-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{inline(h, bi * 100 + i)}</th>)}</tr></thead>
        <tbody>{body.map((r, ri) => <tr key={ri} className="border-b last:border-0 align-top">{r.map((c, ci) => <td key={ci} className={`py-2 pr-3 ${ci === 0 ? "font-semibold" : ""} ${tone(c)}`}>{inline(c, (bi + 1) * 1000 + ri * 10 + ci)}</td>)}</tr>)}</tbody>
      </table></div>
    }
    if (lines.every(l => /^\s*([-*•]|\d+\.)\s+/.test(l))) return <ul key={bi} className="grid gap-1.5 pl-1">{lines.map((l, li) => <li key={li} className="flex gap-2"><span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-brand-blue" /><span>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""), bi * 100 + li)}</span></li>)}</ul>
    if (/^#{1,4}\s/.test(b)) return <p key={bi} className="font-bold">{inline(b.replace(/^#{1,4}\s/, ""), bi)}</p>
    return <p key={bi}>{lines.map((l, li) => <span key={li}>{inline(l, bi * 100 + li)}{li < lines.length - 1 && <br />}</span>)}</p>
  })}</div>
}

export function GrowChat({ m, x, industry, industryLabel, apply, onTab, compact }: { m: Model; x: Inputs; industry: string; industryLabel: string; apply: (p: Partial<Inputs>) => void; onTab: (t: string) => void; compact?: boolean }) {
  const sample = useAI()
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState("")
  const [live, setLive] = useState("")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const ctl = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const mRef = useRef(m); mRef.current = m

  // keep the newest message in view inside the chat box only (never scroll the page)
  useEffect(() => {
    const box = end.current?.parentElement
    if (box && (turns.length || live)) box.scrollTop = box.scrollHeight
  }, [turns, live])

  const related = useMemo(() => findCases(`${industryLabel}`, industry, 4), [industry, industryLabel])

  const tools = () => [
    {
      name: "get_startup",
      description: "Returns the founder's startup as currently entered: name, industry, currency, raise, costs, revenue plan, and the forecast outcomes (runway, break-even month, milestone month) for bear/base/bull. Call this first.",
      execute: () => {
        const x = mRef.current
        const out = (s: any) => ({ cashLastsMonths: isFinite(s.cashOut) ? s.cashOut - 1 : "never runs out", breakEvenMonth: s.breakeven < s.cashOut ? s.breakeven : "not before cash runs out", milestoneMonth: s.targetHit < s.cashOut ? s.targetHit : "not before cash runs out" })
        return {
          name: x.name, about: x.blurb, industry: industryLabel, currency: x.ccy, symbol: x.sym.trim(),
          raise: x.raise, cashInBank: x.cash, monthlyCosts: x.costs, costGrowthPctPerMonth: x.costGrowth,
          monthlyRevenueNow: x.mrr, revenueStartsMonth: x.revStart, firstPaidMonthRevenue: x.revStartMrr, revenueGrowthPctPerMonth: x.growth, grossMarginPct: x.margin,
          nextRoundRevenueTarget: x.target,
          forecast: { bear: out(x.sc.bear), base: out(x.sc.base), bull: out(x.sc.bull) }, startRaisingByMonth: isFinite(x.raiseBy) ? x.raiseBy : null,
        }
      },
    },
    {
      name: "find_cases",
      description: "Searches a sourced library of 46 real companies' monetisation models (pricing, when they started charging, metrics, lessons, source URLs). Returns up to 6 matching cases. Use it before suggesting any revenue model, and cite company + source URL.",
      inputSchema: { type: "object", properties: { query: { type: "string", description: "e.g. 'social app subscription', 'freemium health tracker', 'marketplace take rate'" } }, required: ["query"] },
      execute: (inp: any) => ({ cases: findCases(String(inp?.query ?? ""), industry, 6).map(c => ({
        company: c.company, category: c.category, models: c.models, pricing: c.pricing.slice(0, 400), whenTheyCharged: (c.when ?? "").slice(0, 400),
        metrics: c.metrics.slice(0, 5), lesson: c.lesson, source: c.sources[0],
      })) }),
    },
    {
      name: "get_benchmarks",
      description: "Returns sourced benchmark data: subscription-app conversion (hard paywall vs freemium, trial-to-paid), prices by category, ad revenue per user, B2B free-to-paid conversion, net revenue retention, CAC payback, gross margins by business type, marketplace take rates, growth rates by stage. Each value has its source URL.",
      execute: () => CASE_BENCH_RAW,
    },
    {
      name: "test_revenue_plan",
      description: "Runs the founder's monthly cash forecast with a different revenue/cost plan and returns runway, break-even month and milestone month (base and bear). Use it to check any plan you suggest; never compute these numbers yourself. Omitted fields keep the founder's current values. The last plan tested is offered to the founder as an 'Apply to forecast' button.",
      inputSchema: { type: "object", properties: {
        revenueStartsMonth: { type: "number", description: "0 = already earning" },
        firstPaidMonthRevenue: { type: "number", description: "monthly revenue in the first paid month (when revenueStartsMonth > 0)" },
        monthlyRevenueNow: { type: "number" },
        revenueGrowthPctPerMonth: { type: "number" },
        grossMarginPct: { type: "number" },
        monthlyCosts: { type: "number" },
        summary: { type: "string", description: "one line describing the plan, e.g. 'Paid tier at €3.99/month from month 6'" },
      } },
      execute: (inp: any) => {
        const x = mRef.current
        const num = (v: any, d: number) => (v == null || !isFinite(Number(v)) ? d : Number(v))
        const patch: Partial<Inputs> = {
          revStart: Math.max(0, Math.round(num(inp.revenueStartsMonth, x.revStart))),
          revStartMrr: Math.max(0, num(inp.firstPaidMonthRevenue, x.revStartMrr)),
          mrr: Math.max(0, num(inp.monthlyRevenueNow, x.mrr)),
          growth: num(inp.revenueGrowthPctPerMonth, x.growth),
          margin: Math.min(100, Math.max(0, num(inp.grossMarginPct, x.margin))),
          // with a spend plan on, costs come from the plan's lines, so the advisor leaves them alone
          ...(x.plan.costAt ? {} : { costs: Math.max(0, num(inp.monthlyCosts, x.costs)) }),
        }
        const plan = { ...x.plan, revStart: patch.revStart!, revStartMrr: patch.revStartMrr!, mrr: patch.mrr!, growth: patch.growth! / 100, margin: patch.margin! / 100, costs: patch.costs ?? x.plan.costs }
        const base = simulate(plan), bear = simulate(plan, 0.5, 1.1)
        setProposal({ patch, summary: String(inp.summary || "Revenue plan suggested in the chat") })
        const o = (s: any) => ({ cashLastsMonths: isFinite(s.cashOut) ? s.cashOut - 1 : "never runs out", breakEvenMonth: s.breakeven < s.cashOut ? s.breakeven : "not before cash runs out", milestoneMonth: s.targetHit < s.cashOut ? s.targetHit : "not before cash runs out" })
        return { base: o(base), bear: o(bear), monthlyRevenueAt12: Math.round(base.rows[11].mrr), monthlyRevenueAt24: Math.round(base.rows[23].mrr) }
      },
    },
  ]

  const RULES = () => `You are Bob, the AI agent inside raise/maths. Frank, short, numbers first. You are the growth, fundraising and monetisation advisor, a tool for early-stage founders. The founder is working on "${m.name}" (${industryLabel}).

How to answer:
- Call get_startup first. Use find_cases (and get_benchmarks for conversion, price or margin numbers) before suggesting revenue models. Ground each idea in 1–2 real cases: name the company and link its source as [Company](url). Values marked [EST], [DERIVED], [CLAIM] or [WEAK] must be described as estimates.
- Never calculate runway, break-even or milestone months yourself. Use test_revenue_plan for any plan you suggest and quote its results.
- Be frank and specific to this startup and what the founder says they want. Prefer 2–3 concrete options with price points, when to start charging and the trade-off of each.
- Label assumptions as assumptions. If you lack something that changes the answer, ask one short question at the end.
- When you compare options (revenue models, pricing, channels, timing), answer with ONE markdown table first, columns exactly: | Option | Fits now | What unlocks it | Verdict |. "Fits now" is one of Strong / Conditional / Weak / Not yet. "What unlocks it" is the concrete evidence or number that would make it fit. "Verdict" is one short sentence with a figure from test_revenue_plan or a case. Then at most 3 short lines of explanation.
- End every answer with a line starting "Based on:" naming what you used: the founder's numbers as entered, the cases you cited, and which figures are estimates.
- Plain English, short: under 240 words. Use "- " bullets outside tables, **bold** for key numbers. Use the founder's currency symbol (${m.sym.trim()}). This is not financial advice; never tell the founder what to invest in.`

  async function send(text: string) {
    const q = text.trim()
    if (!q || busy || !sample) return
    const next: Turn[] = [...turns, { role: "user", content: q }]
    setTurns(next); setDraft(""); setLive(""); setBusy(true); setStatus("Thinking…")
    ctl.current = new AbortController()
    try {
      const input = [{ role: "user" as const, content: RULES() }, { role: "assistant" as const, content: "Understood. I'll use the tools and cite real cases." }, ...next.map(t => ({ role: t.role, content: t.content }))]
      const { text: answer } = await sample(input, {
        cache: false, signal: ctl.current.signal, tools: tools(),
        onText: ({ text: t }: { text: string }) => { setLive(t); setStatus("") },
      })
      setTurns([...next, { role: "assistant", content: answer }]); setLive("")
      setStatus("")
    } catch (e: any) {
      const c = e?.code
      if (e?.text) setTurns([...next, { role: "assistant", content: e.text }])
      setLive("")
      if (c === "not_granted") { setStatus(""); openSignIn() }
      else if (c === "cancelled") setStatus("Stopped.")
      else if (c === "rate_limited") setStatus(e?.message || "Daily limit reached. The quick questions still work.")
      else setStatus("Bob couldn't finish. Try again.")
    } finally { setBusy(false) }
  }

  const quick = (id: string, label: string) => {
    const a = answer(id, mRef.current, x, industry)
    setTurns(t => [...t, { role: "user", content: label }, { role: "assistant", content: a.text, local: a }])
  }
  const typed = (q: string) => {
    if (sample) return send(q)
    if (!q.trim()) return
    setTurns(t => [...t, { role: "user", content: q.trim() }, { role: "assistant", content: "I answer the quick questions below for anyone. For questions in your own words, sign in with your email (free), so I can keep your limit fair.", local: { checks: [], text: "", act: { label: "Sign in", tab: "__signin" } } }])
    setDraft("")
  }
  const act = (a: BobAnswer) => {
    if (a.act?.patch) { apply(a.act.patch); setTimeout(() => quick("last", "And now?"), 0) }
    else if (a.act?.tab === "__signin") openSignIn()
    else if (a.act?.tab) onTab(a.act.tab)
    else if (a.act) quick("raise", "How much should I raise?")
  }

  return (
    <div className={`grid gap-5 ${compact ? "" : "lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"}`}>
      <div className="flex min-h-[420px] min-w-0 flex-col self-start rounded-[18px] bg-card lift">
        <div className="flex items-center gap-3 border-b px-5 py-3.5">
          <BobMark size={34} />
          <div className="min-w-0"><div className="font-semibold leading-tight">Bob</div><div className="text-[12px] text-muted-foreground">{sample ? "Online · reads your numbers" : "Quick answers · sign in to ask your own"}</div></div>
          <span className="ml-auto size-2 rounded-full bg-brand-mint shadow-[0_0_0_4px_hsl(var(--ok-soft))]" />
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5" style={{ maxHeight: 520 }}>
          {turns.length === 0 && !live && (
            <div className="grid grid-cols-[32px_1fr] items-start gap-2.5">
              <BobMark size={28} />
              <div className="rounded-2xl rounded-tl-md bg-soft px-4 py-3 text-[15px]">Hi, I'm Bob. I check every answer against {m.name}'s forecast before I say it. Pick a question below{sample ? " or ask your own" : ""}.</div>
            </div>
          )}
          {turns.map((t, i) => t.role === "user"
            ? <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-blue px-4 py-2.5 text-[15px] text-white">{t.content}</div>
            : <div key={i} className="grid grid-cols-[32px_1fr] items-start gap-2.5">
                <BobMark size={28} />
                <div className="min-w-0 rounded-2xl rounded-tl-md bg-soft px-4 py-3 text-[15px] leading-relaxed">
                  {t.local?.checks.length ? <div className="mb-2 flex flex-wrap gap-1.5">{t.local.checks.map(c => <span key={c} className="rounded-full border border-line bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground"><span className="text-ok">✓</span> {c}</span>)}</div> : null}
                  {t.local ? <p className="whitespace-pre-line">{t.content}</p> : <Rich text={t.content} />}
                  {t.local?.act && <button type="button" onClick={() => act(t.local!)} className="mt-2.5 rounded-full bg-ink px-3.5 py-1.5 text-[13px] font-semibold text-ink-fg">{t.local.act.label}</button>}
                </div>
              </div>)}
          {live && <div className="grid grid-cols-[32px_1fr] items-start gap-2.5"><BobMark size={28} /><div className="min-w-0 rounded-2xl rounded-tl-md bg-soft px-4 py-3 text-[15px] leading-relaxed"><Rich text={live} /></div></div>}
          {status && <div className="text-[13px] text-muted-foreground">{status}</div>}
          <div ref={end} />
        </div>
        {proposal && (
          <div className="mx-4 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sky px-4 py-3">
            <span className="text-sm"><b>Tested plan:</b> {proposal.summary}</span>
            <span className="flex gap-2">
              <button type="button" onClick={() => { apply(proposal.patch); setProposal(null); onTab("forecast") }} className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-ink-fg">Apply to forecast</button>
              <button type="button" onClick={() => setProposal(null)} className="rounded-full bg-card px-3.5 py-1.5 text-xs font-semibold">Dismiss</button>
            </span>
          </div>
        )}
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {QUICK.map(q => <button key={q.id} type="button" disabled={busy} onClick={() => quick(q.id, q.label)} className="rounded-full border border-line bg-card px-3 py-1.5 text-[13px] font-medium hover:border-brand-blue hover:text-brand-blue disabled:opacity-50">{q.label}</button>)}
        </div>
        <form className="flex gap-2 border-t p-3" onSubmit={e => { e.preventDefault(); typed(draft) }}>
          <label htmlFor="ask" className="sr-only">Ask Bob</label>
          <textarea id="ask" rows={1} value={draft} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); typed(draft) } }}
            placeholder={`Ask Bob about ${m.name}…`}
            className="min-h-[44px] flex-1 resize-none rounded-full border border-transparent bg-soft px-4 py-2.5 text-[15px] outline-none focus:border-brand-blue" />
          {busy
            ? <button type="button" onClick={() => ctl.current?.abort()} className="rounded-full border border-input bg-card px-4 text-sm font-semibold">Stop</button>
            : <button type="submit" disabled={!draft.trim()} className="rounded-full bg-brand-blue px-5 text-sm font-semibold text-white disabled:opacity-50">Ask</button>}
        </form>
        <p className="px-4 pb-3 text-[11px] text-muted-foreground">Bob gives general information from your numbers, not financial, legal or investment advice.</p>
      </div>

      {!compact && <div className="grid min-w-0 content-start gap-3">
        <div className="flex items-baseline justify-between gap-2"><h3 className="text-lg font-semibold tracking-[-0.02em]">Cases Bob uses</h3><span className="text-xs text-muted-foreground">{CASES.length} in the library</span></div>
        {related.slice(0, 3).map(c => (
          <div key={c.id} className="grid gap-1.5 rounded-[18px] bg-card lift p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold">{c.company}</span>
              <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{c.models.slice(0, 2).join(" · ")}</span>
            </div>
            <p className="line-clamp-3 text-[13px]">{c.lesson}</p>
            {SHOW_SOURCES && c.sources[0] && <a href={c.sources[0]} target="_blank" rel="noopener" className="text-[12px] font-semibold text-brand-blue underline underline-offset-2">Source →</a>}
          </div>
        ))}
        {CASE_BENCH.length > 0 && (
          <div className="rounded-[18px] bg-soft p-4">
            <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Benchmarks Bob uses</div>
            <ul className="mt-2 grid gap-1.5 text-[13px]">{CASE_BENCH.slice(0, 3).map(b => <li key={b.label}><b>{b.value}</b> {b.label}{SHOW_SOURCES && <> · <a href={b.source} target="_blank" rel="noopener" className="underline underline-offset-2">source</a></>}</li>)}</ul>
          </div>
        )}
      </div>}
    </div>
  )
}
