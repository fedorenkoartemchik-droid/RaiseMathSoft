// Lesson 2: How long will the money last once you hire? Month-by-month cash with growth and hires (salary plus
// Spanish employer social security), Paul Graham's default-alive test, and Fast as the real case.
import { useState } from "react"
import { SPAIN_EMPLOYER_SS, cashPath } from "@/lib/lessons"
import { FAST, L2_QUIZ } from "@/lib/lesson-content"
import { CaseCard, Field, Formula, Grid, P, Part, Quiz, Ref, Remember, Verdict, Waiting, Working, eur, num, pct } from "./kit"

/** Month-by-month cash as small columns; the month cash runs out is marked. */
function CashChart({ months, zero }: { months: { m: number; cash: number }[]; zero: number | null }) {
  const show = months.slice(0, 36), max = Math.max(1, ...show.filter(x => zero === null || x.m < zero).map(x => Math.max(0, x.cash)))
  return (
    <figure className="grid gap-2 rounded-[20px] bg-card p-5 lift">
      <figcaption className="text-[14px] font-semibold">Cash at the end of each month</figcaption>
      <div className="flex h-36 items-end gap-[3px]" role="img" aria-label={zero === null ? "Cash stays above zero for 36 months" : `Cash runs out in month ${zero + 1}`}>
        {show.map(x => {
          const out = zero !== null && x.m >= zero  // once the money is gone it stays gone, whatever revenue does later
          return <span key={x.m} className={`min-w-0 flex-1 rounded-t-[3px] ${out ? "bg-bad" : "bg-brand-blue"}`}
            style={{ height: `${out ? 6 : Math.max(2, (x.cash / max) * 100)}%` }} title={out ? `Month ${x.m + 1}: out of money` : `Month ${x.m + 1}: ${eur(x.cash)}`} />
        })}
      </div>
      <div className="flex justify-between font-mono text-[11px] text-muted-foreground"><span>Month 1</span><span>12</span><span>24</span><span>36</span></div>
    </figure>
  )
}

export function L2() {
  const [cashS, setCash] = useState(""), [spendS, setSpend] = useState(""), [revS, setRev] = useState(""), [growS, setGrow] = useState("")
  const [hiresS, setHires] = useState(""), [salaryS, setSalary] = useState(""), [startS, setStart] = useState(""), [taxS, setTax] = useState("")
  const cash = num(cashS), spend = num(spendS), revenue = num(revS) ?? 0, growth = (num(growS) ?? 0) / 100
  const hires = num(hiresS) ?? 0, salary = num(salaryS) ?? 0, start = Math.max(1, Math.round(num(startS) ?? 1)) - 1
  const tax = num(taxS) !== null ? num(taxS)! / 100 : SPAIN_EMPLOYER_SS
  const ready = cash !== null && spend !== null
  const base = ready ? cashPath({ cash: cash!, spend: spend!, revenue, growth, tax }) : null
  const plan = ready ? cashPath({ cash: cash!, spend: spend!, revenue, growth, tax, hires: hires > 0 && salary > 0 ? [{ count: hires, salary, start }] : [] }) : null
  const hireCost = salary * (1 + tax)
  const fastNet = FAST.burn - FAST.revenue2021 / 12

  return (
    <>
      <Part n={1} title="Your plan">
        <Grid cols={4}>
          <Field label="Cash in the bank" value={cashS} set={setCash} />
          <Field label="Monthly spend today" hint="Before any new hires." value={spendS} set={setSpend} />
          <Field label="Monthly revenue" value={revS} set={setRev} />
          <Field label="Revenue growth a month" unit="%" after value={growS} set={setGrow} placeholder="0" />
        </Grid>
        <Grid cols={4}>
          <Field label="People you'll hire" unit="" value={hiresS} set={setHires} placeholder="0" />
          <Field label="Gross salary each, a month" value={salaryS} set={setSalary} />
          <Field label="Starting in month" unit="" value={startS} set={setStart} placeholder="1" />
          <Field label="Employer social security" unit="%" after value={taxS} set={setTax} placeholder={(SPAIN_EMPLOYER_SS * 100).toFixed(2)} hint="Spain, standard contract." />
        </Grid>
      </Part>

      <Part n={2} title="What a hire really costs">
        <Formula eq="Cost of a hire = Gross salary × (1 + Employer social security)" parts={[
          ["Gross salary", "What's on the contract, before the employee's own tax"],
          ["Employer social security", "What the company pays on top. In Spain on a standard permanent contract: 23.60% + 5.50% + 0.20% + 0.60% + 0.75% = 30.65%, plus accident insurance that depends on the job"],
        ]} />
        <P muted>Those five rates are the 2026 employer shares for common contingencies, unemployment, FOGASA, training and the MEI.<Ref id="ss2026" /></P>
        {salary > 0 ? (
          <Working lines={[
            <>{eur(salary)} × (1 + {pct(tax, 2)}) = {eur(hireCost)} a month per person</>,
            ...(hires > 1 ? [<>{hires} people × {eur(hireCost)} = {eur(hires * hireCost)} a month</>] : []),
          ]} />
        ) : <Waiting what="Add a salary in part 1 to see what a hire costs." />}
      </Part>

      <Part n={3} title="Month by month">
        <Formula eq="Cash next month = Cash − Spend + Revenue" parts={[["Spend", "Today's spend, plus every hire from their start month"], ["Revenue", "Grows by your monthly growth rate"]]} />
        {!base || !plan ? <Waiting /> : (
          <>
            <CashChart months={plan.months} zero={plan.zero} />
            <Working lines={[
              <>Without the hires, cash {base.zero === null ? "lasts beyond 4 years" : `runs out in month ${base.zero + 1}`}</>,
              <>With the hires, cash {plan.zero === null ? "lasts beyond 4 years" : `runs out in month ${plan.zero + 1}`}</>,
              ...(base.zero !== null && plan.zero !== null && base.zero !== plan.zero ? [<>The hires cost you {base.zero - plan.zero} months of runway</>] : []),
            ]} />
          </>
        )}
      </Part>

      <Part n={4} title="Default alive or default dead?">
        <P>Paul Graham's test: on today's spend and growth, does revenue catch up with spend before the money runs out? If yes, you're default alive. If not, you're default dead and need to change something, or raise in time.<Ref id="pg" /></P>
        {!plan ? <Waiting /> : plan.alive ? (
          <Verdict tone="ok" title="Default alive">Revenue catches spend in month {plan.breakeven! + 1}{plan.zero === null ? ", with cash to spare." : `, before cash runs out in month ${plan.zero + 1}.`}</Verdict>
        ) : (
          <Verdict tone="bad" title="Default dead">{plan.breakeven === null ? "Revenue doesn't catch spend within 4 years." : `Revenue catches spend in month ${plan.breakeven + 1}, but cash runs out in month ${plan.zero! + 1}.`} Raise with 12 to 18 months left,<Ref id="crv" /> cut spend, or grow faster.</Verdict>
        )}
      </Part>

      <Part n={5} title="A real company: Fast">
        <CaseCard name="Fast" src={["fastFF", "fastBoB", "fastTC"]} sub="One-click checkout, San Francisco · shut down April 2022"
          note={<>Its burn was mostly payroll<Ref id="fastBoB" />: it had hired nearly {FAST.staff} people.<Ref id="fastDU" /> When it couldn't raise again, it closed.<Ref id="fastTC" /></>}
          lines={[
            <>Raised about {eur(FAST.raised, "$")} in total</>,
            <>Revenue in 2021: about {eur(FAST.revenue2021, "$")}, so {eur(FAST.revenue2021 / 12, "$")} a month</>,
            <>Burn: about {eur(FAST.burn, "$")} a month</>,
            <>Net burn ≈ {eur(FAST.burn, "$")} − {eur(FAST.revenue2021 / 12, "$")} = {eur(fastNet, "$")} a month</>,
            <>All the money it raised ÷ net burn = {(FAST.raised / fastNet).toFixed(1)} months</>,
          ]} />
        <P>Fast hired as if revenue would follow. It didn't, and a company that had raised over $100M ran out of road in about a year of burn. Hiring is the biggest lever on your runway, in both directions.</P>
      </Part>

      <Part n={6} title="Check yourself"><Quiz quiz={L2_QUIZ} /></Part>

      <Part n={7} title="What to remember">
        <Remember items={[
          "A hire in Spain costs salary plus about 30.65% employer social security.",
          "Model cash month by month: hires from their start date, revenue with its growth.",
          "Ask Paul Graham's question early: does revenue catch spend before the money runs out?",
        ]} />
      </Part>
    </>
  )
}
