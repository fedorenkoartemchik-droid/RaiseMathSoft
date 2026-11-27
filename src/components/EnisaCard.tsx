import { More } from "@/components/ui/more"
// "Add public money?" — an ENISA participative loan next to the equity round. Shows what it changes (runway, equity
// needed for the milestone, what founders keep) and what it costs. Rules and sources: src/lib/enisa.ts.
import type { Inputs, Model } from "@/lib/model"
import { NumField } from "@/components/NumField"
import { ENISA, enisaRate } from "@/lib/enisa"
import { money, pct } from "@/lib/format"

const months = (n: number) => (isFinite(n) ? `${n} months` : "beyond the forecast")

export function EnisaCard({ m, onChange }: { m: Model; onChange: (p: Partial<Inputs>) => void }) {
  const e = m.enisa, x = m.inputs, s = "€"
  const on = e.amount > 0
  const euro = m.ccy === "EUR"
  const ownToday = Math.max(0, x.ownFunds ?? 0)
  const saved = e.equityNo != null && e.equityWith != null ? e.equityNo - e.equityWith : null
  const kept = e.keepNo != null && e.keepWith != null ? e.keepWith - e.keepNo : null

  return (
    <div className="grid gap-4 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-medium text-muted-foreground">Add public money?</div>
          <div className="mt-0.5 text-[clamp(19px,2.2vw,23px)] font-semibold leading-tight tracking-[-0.025em]">An ENISA loan next to your round</div>
        </div>
        <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold">Spain only</span>
      </div>
      <p className="text-[14px] leading-relaxed text-muted-foreground">
        {money(ENISA.min, s)}–{money(ENISA.max, s)}, no shares, no personal guarantee. Your round counts as own funds, so it unlocks the loan.
      </p>

      {!euro ? <p className="rounded-xl bg-warn-soft px-3 py-2 text-[13px] text-warn">ENISA lends in euros to companies incorporated in Spain. Switch the currency to EUR to plan one.</p> : <>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))] gap-3">
          <NumField id="ownFunds" label="Own funds before the round" value={ownToday} onChange={v => onChange({ ownFunds: v })} prefix={s} src={{ kind: x.ownFunds != null ? "you" : "example", at: "" }}
            help="Share capital plus reserves, minus accumulated losses, from your last balance sheet (fondos propios)." />
          <NumField id="loan" label="Loan amount" value={e.amount} onChange={v => onChange({ loan: v })} prefix={s} src={{ kind: on ? "you" : "example", at: "" }}
            help={`ENISA lends ${money(ENISA.min, s)} to ${money(ENISA.max, s)}, up to your own funds after the round.`} />
          <NumField id="loanMonth" label="Lands in month" value={on ? e.month : ENISA.defaultMonth + 1} onChange={v => onChange({ loanMonth: Math.max(0, Math.round(v) - 1) })} src={{ kind: x.loanMonth != null ? "you" : "est", at: "", note: "ENISA doesn't publish a timeline; a few months after the round is a guess" }}
            help="Month 1 is the month the round lands. Applying and approval take time." />
        </div>

        <div className="flex flex-wrap gap-2">
          {e.max >= ENISA.min && e.amount !== e.max && <button type="button" onClick={() => onChange({ loan: e.max })} className="rounded-full bg-brand-blue px-4 py-2 text-[13px] font-semibold text-white">Use the most you qualify for: {money(e.max, s)}</button>}
          {on && <button type="button" onClick={() => onChange({ loan: 0 })} className="rounded-full bg-soft px-4 py-2 text-[13px] font-semibold">Remove the loan</button>}
          {e.max < ENISA.min && <span className="text-[13px] text-muted-foreground">Own funds after the round are {money(e.ownAfter, s)}: below the {money(ENISA.min, s)} minimum loan.</span>}
        </div>

        {on && <>
          {e.problems.length > 0 && <ul className="grid gap-1 rounded-xl bg-bad-soft px-3 py-2 text-[13px] text-bad">{e.problems.map(p => <li key={p}>{p}</li>)}</ul>}

          {saved != null && saved > 0 && kept != null && (
            <p className="rounded-2xl bg-ok-soft px-4 py-3 text-[15px] font-semibold text-ok">
              To reach your milestone you'd need {money(saved, s)} less from investors, and founders keep {pct(kept)} more of the company.
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-[14px]">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1.5 font-medium" /><th className="py-1.5 text-right font-medium">Equity only</th><th className="py-1.5 text-right font-medium">With {money(e.amount, s)} ENISA</th></tr></thead>
              <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:py-2">
                <tr><td>Runway with this raise</td><td className="text-right font-mono">{months(e.runwayNo)}</td><td className="text-right font-mono font-semibold">{months(m.runway)}</td></tr>
                <tr><td>Equity needed for your milestone</td><td className="text-right font-mono">{e.equityNo != null ? money(e.equityNo, s) : "—"}</td><td className="text-right font-mono font-semibold">{e.equityWith != null ? money(e.equityWith, s) : "—"}</td></tr>
                <tr><td>Founders keep, raising that</td><td className="text-right font-mono">{e.keepNo != null ? pct(e.keepNo) : "—"}</td><td className="text-right font-mono font-semibold">{e.keepWith != null ? pct(e.keepWith) : "—"}</td></tr>
              </tbody>
            </table>
          </div>
          {e.minEquity > 0 && e.equityWith === e.minEquity && <p className="-mt-2 text-[12px] text-muted-foreground">With the loan, the own-funds rule sets the raise: at least {money(e.minEquity, s)} of equity, so own funds reach {money(e.amount, s)}.</p>}

          {e.sch && (
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] gap-3">
              <div className="rounded-2xl border border-line px-4 py-3"><dt className="text-xs text-muted-foreground">Opening fee (0.5%)</dt><dd className="mt-0.5 text-[15px] font-bold">{money(e.sch.fee, s)}</dd></div>
              <div className="rounded-2xl border border-line px-4 py-3"><dt className="text-xs text-muted-foreground">Interest in the forecast, at {pct(enisaRate())}</dt><dd className="mt-0.5 text-[15px] font-bold">{money(e.sch.interest, s)}</dd></div>
              <div className="rounded-2xl border border-line px-4 py-3"><dt className="text-xs text-muted-foreground">Repayments</dt><dd className="mt-0.5 text-[15px] font-bold">{money(e.sch.quarterly, s)} a quarter</dd><dd className="text-xs text-muted-foreground">months {e.sch.repayFrom}–{e.sch.repayTo}</dd></div>
            </dl>
          )}

          <More label="Interest and conditions"><ul className="grid gap-1.5">
            {[
              `Interest: Euribor (${pct(ENISA.euribor, 2)}, October 2026 average) plus 4%, the spread a 2025 guide to this line gives for a good rating (6% for a weaker one). ENISA doesn't publish it.`,
              "A second interest tranche tied to your profitability applies once you make money; it isn't in the forecast.",
              ...(e.amount > ENISA.auditAbove ? ["Loans over €300,000 need audited accounts."] : []),
              "No dividends or capital reductions without ENISA's approval while the loan runs. Real estate and financial companies can't apply.",
              "Break-even and 'default alive' stay operating tests: the loan adds cash, it doesn't make the business profitable.",
            ].map(t => <li key={t} className="flex gap-2"><span className="mt-[0.5em] size-1.5 shrink-0 rounded-full bg-amber" />{t}</li>)}
          </ul></More>
        </>}
      </>}

      <More label="Rules">
        Rules from <a className="underline" href={ENISA.src.rules} target="_blank" rel="noreferrer">ENISA's Startups y pymes line</a> (25k–1.5M, own funds at least the loan, up to 7 years, up to 2 years' grace, quarterly repayments, 0.5% fee).
        Rates: <a className="underline" href={ENISA.src.euribor} target="_blank" rel="noreferrer">Euribor</a>, <a className="underline" href={ENISA.src.spread} target="_blank" rel="noreferrer">spread</a>. Not financial advice: ENISA decides each application on the business plan.
      </More>
    </div>
  )
}
