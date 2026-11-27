// Lesson 8: What if it goes wrong? Best, base and worst case on the founder's numbers, the spend cut that keeps 12
// months of runway in the worst case, and Airbnb in May 2020 as the real case.
import { useState } from "react"
import { cashPath } from "@/lib/lessons"
import { AIRBNB, L8_QUIZ } from "@/lib/lesson-content"
import { Bars, CaseCard, Field, Formula, Grid, P, Part, Quiz, Ref, Remember, Verdict, Waiting, Working, eur, num, pct } from "./kit"

const runway = (r: ReturnType<typeof cashPath>) => (r.zero === null ? 48 : r.zero)

/** The smallest spend cut, in 5% steps, that keeps the worst case above `target` months. */
function cutFor(o: Parameters<typeof cashPath>[0], target: number) {
  for (let c = 0; c <= 0.9; c += 0.05) if (runway(cashPath({ ...o, spendCut: c })) >= target) return c
  return null
}

export function L8() {
  const [cashS, setCash] = useState(""), [spendS, setSpend] = useState(""), [revS, setRev] = useState(""), [growS, setGrow] = useState("")
  const [dropS, setDrop] = useState(""), [cutS, setCut] = useState("")
  const cash = num(cashS), spend = num(spendS), revenue = num(revS) ?? 0, growth = (num(growS) ?? 0) / 100
  const drop = (num(dropS) ?? 50) / 100, cut = (num(cutS) ?? 0) / 100
  const ready = cash !== null && spend !== null
  const base = { cash: cash ?? 0, spend: spend ?? 0, revenue, growth, hires: [] as never[] }
  const cases = ready ? [
    { label: "Best: growth 1.5× faster", r: cashPath({ ...base, growth: growth * 1.5 }), tone: "bg-ok" },
    { label: "Base: your plan", r: cashPath(base), tone: "bg-brand-blue" },
    { label: `Worst: revenue −${pct(drop, 0)}, no growth`, r: cashPath({ ...base, revenue: revenue * (1 - drop), growth: 0 }), tone: "bg-bad" },
  ] : null
  const worst = { ...base, revenue: revenue * (1 - drop), growth: 0 }
  const withCut = ready ? cashPath({ ...worst, spendCut: cut }) : null
  const need = ready ? cutFor(worst, 12) : null
  const share = AIRBNB.laidOff / AIRBNB.staff

  return (
    <>
      <Part n={1} title="Your base case">
        <Grid cols={4}>
          <Field label="Cash in the bank" value={cashS} set={setCash} />
          <Field label="Monthly spend" value={spendS} set={setSpend} />
          <Field label="Monthly revenue" value={revS} set={setRev} />
          <Field label="Revenue growth a month" unit="%" after value={growS} set={setGrow} placeholder="0" />
        </Grid>
        <Grid cols={2}>
          <Field label="Worst case: revenue falls by" unit="%" after value={dropS} set={setDrop} placeholder="50" hint="Airbnb expected 2020 revenue to fall by more than half." />
          <Field label="Spend cut you'd make" unit="%" after value={cutS} set={setCut} placeholder="0" />
        </Grid>
      </Part>

      <Part n={2} title="Three cases">
        <Formula eq="Runway in each case = months until cash < 0" parts={[["Same maths as lesson 2", "Cash next month = cash − spend + revenue, with revenue growing at that case's rate"]]} />
        {!cases ? <Waiting /> : (
          <>
            <Bars max={48} fmt={v => (v >= 48 ? "48+ mo" : `${v} mo`)} rows={cases.map(c => ({ label: c.label, v: runway(c.r), tone: c.tone }))} />
            <P muted>Bars stop at 48 months.</P>
          </>
        )}
      </Part>

      <Part n={3} title="The cut that keeps you alive">
        <Formula eq="New spend = Spend × (1 − Cut)" parts={[["Cut", "The share of monthly spend you'd remove: often hiring freezes, tools, marketing, and sometimes people"]]} />
        <P muted>Why 12 months: that's the low end of the window to open a new round, 12 to 18 months before the money runs out.<Ref id="crv" /></P>
        {!withCut ? <Waiting /> : (
          <>
            <Working lines={[
              <>Worst-case revenue = {eur(revenue)} × (1 − {pct(drop, 0)}) = {eur(revenue * (1 - drop))}</>,
              <>With a {pct(cut, 0)} cut, spend = {eur(spend!)} × {(1 - cut).toFixed(2)} = {eur(spend! * (1 - cut))}</>,
              <>Worst-case runway with that cut: {withCut.zero === null ? "48+ months" : `${withCut.zero} months`}</>,
            ]} />
            <Verdict tone={need === 0 ? "ok" : need !== null ? "warn" : "bad"} title={need === 0 ? "You survive the worst case with 12+ months" : need !== null ? `Decide now: a ${pct(need, 0)} cut keeps 12 months in the worst case` : "Even a 90% cut doesn't give 12 months"}>
              {need === 0 ? "Keep the plan, and watch the trigger that would tell you the worst case has started." : need !== null ? "Write down today which costs make up that cut, and the trigger (a revenue level or a date) that sets it off." : "Raise now or change the plan: the worst case leaves no room."}
            </Verdict>
          </>
        )}
      </Part>

      <Part n={4} title="A real company: Airbnb, May 2020">
        <CaseCard name="Airbnb" src={["cnn", "sangle"]} sub="Travel stopped in spring 2020" lines={[
          <>Revenue forecast for 2020: less than half of 2019's</>,
          <>Raised {eur(AIRBNB.raisedApr2020, "$")} in April 2020</>,
          <>Laid off {AIRBNB.laidOff.toLocaleString("en")} of {AIRBNB.staff.toLocaleString("en")} staff = {pct(share)}</>,
        ]} note="It raised money in April and cut a quarter of its staff in May: both levers, pulled early. That speed comes from knowing your worst case before you need it." />
      </Part>

      <Part n={5} title="Check yourself"><Quiz quiz={L8_QUIZ} /></Part>

      <Part n={6} title="What to remember">
        <Remember items={[
          "Run best, base and worst case. Spend on the base case.",
          "Know today which cut keeps 12 months in the worst case, and what triggers it.",
          "Raising and cutting both take time: decide before you need to.",
        ]} />
      </Part>
    </>
  )
}
