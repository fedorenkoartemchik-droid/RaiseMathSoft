// Lesson 6: Are you growing fast enough? Compound monthly growth from two readings, its weekly and yearly
// equivalents against Paul Graham's and Battery's benchmarks, months to a target ARR, and ConvertKit as the case.
import { useState } from "react"
import { growthMetrics } from "@/lib/lessons"
import { CONVERTKIT, L6_QUIZ } from "@/lib/lesson-content"
import { CaseCard, Field, Formula, Grid, P, Part, Quiz, Ref, Remember, Verdict, Waiting, Working, eur, num, pct } from "./kit"

export function L6() {
  const [nowS, setNow] = useState(""), [thenS, setThen] = useState(""), [mS, setM] = useState(""), [tS, setT] = useState("")
  const now = num(nowS), then = num(thenS), months = num(mS) ?? 3, target = (num(tS) ?? 1) * 1e6
  const g = now !== null && then !== null && then > 0 ? growthMetrics({ mrrNow: now, mrrThen: then, months, targetArr: target }) : null
  const ck = growthMetrics({ mrrNow: CONVERTKIT.end2016, mrrThen: CONVERTKIT.start2016, months: 12, targetArr: 1e6 })
  const ckSprint = growthMetrics({ mrrNow: CONVERTKIT.dec2015, mrrThen: CONVERTKIT.sep2015, months: 3, targetArr: 1e6 })

  return (
    <>
      <Part n={1} title="Your numbers">
        <Grid cols={4}>
          <Field label="Monthly recurring revenue now" value={nowS} set={setNow} />
          <Field label="Monthly recurring revenue then" value={thenS} set={setThen} />
          <Field label="Months between them" unit="" value={mS} set={setM} placeholder="3" />
          <Field label="Target ARR (€M)" unit="" value={tS} set={setT} placeholder="1" />
        </Grid>
      </Part>

      <Part n={2} title="Your growth rate">
        <Formula eq="Monthly growth = (MRR now ÷ MRR then)^(1 ÷ months) − 1" parts={[["Why the root", "Growth compounds. Doubling in 3 months is 26% a month, not 33%"]]} />
        <Formula eq="ARR = MRR × 12" parts={[["ARR", "Annual recurring revenue: what you'd bill in a year at today's rate"]]} />
        {!g ? <Waiting /> : (
          <Working lines={[
            <>Monthly growth = ({eur(now!)} ÷ {eur(then!)})^(1/{months}) − 1 = {pct(g.monthly)}</>,
            <>Per week: {pct(g.weekly)}. Per year: {g.yearly.toFixed(1)}×</>,
            <>ARR = {eur(now!)} × 12 = {eur(g.arr)}</>,
            <>Months to {eur(target)} ARR at this pace: {isFinite(g.toTarget) ? g.toTarget.toFixed(0) : "never, at this pace"}</>,
          ]} />
        )}
      </Part>

      <Part n={3} title="Is it fast enough?">
        <P>Two benchmarks. Early on, Paul Graham calls 5–7% a week a good growth rate during Y Combinator, 10% exceptional, and 1% a sign you haven't figured it out yet.<Ref id="pgGrowth" /> Later, Battery Ventures' T2D3: triple revenue two years running, then double it three years running.<Ref id="battery" /></P>
        {g && (
          <Verdict tone={g.weekly >= 0.05 || g.yearly >= 3 ? "ok" : g.yearly >= 2 ? "warn" : "bad"}
            title={g.weekly >= 0.05 ? "Fast: at or above 5% a week" : g.yearly >= 3 ? "On a T2D3 pace: at least triple a year" : g.yearly >= 2 ? "Doubling a year: good, not venture-fast yet" : "Slow for a venture-backed startup"}>
            You're growing {pct(g.weekly)} a week, {g.yearly.toFixed(1)}× a year.
          </Verdict>
        )}
      </Part>

      <Part n={4} title="A real company: ConvertKit">
        <div className="grid gap-3 md:grid-cols-2">
          <CaseCard name="ConvertKit, end of 2015" src="barry15" sub="Email marketing for creators · bootstrapped" lines={[
            <>Sep 2015: ${CONVERTKIT.sep2015.toLocaleString("en")} MRR</>,
            <>Dec 2015: ${CONVERTKIT.dec2015.toLocaleString("en")} MRR</>,
            <>Compounded: {pct(ckSprint.monthly)} a month over 3 months</>,
          ]} note="Nathan Barry wrote they were averaging about 40% a month. Averaging each month's rate gives a different number from compounding the whole stretch, so always say which one you mean." />
          <CaseCard name="ConvertKit, 2016" src="barry16" sub="The year after" lines={[
            <>Jan 2016: ${CONVERTKIT.start2016.toLocaleString("en")} MRR</>,
            <>End of 2016: ${CONVERTKIT.end2016.toLocaleString("en")} MRR</>,
            <>{ck.yearly.toFixed(1)}× in a year = {pct(ck.monthly)} a month</>,
          ]} note="Well above T2D3's triple, and it ended the year profitable." />
        </div>
      </Part>

      <Part n={5} title="Check yourself"><Quiz quiz={L6_QUIZ} /></Part>

      <Part n={6} title="What to remember">
        <Remember items={[
          "Growth compounds: use (now ÷ then)^(1/months) − 1, not a simple average.",
          "Early: 5–7% a week is good. Later: T2D3, triple then double.",
          "Know how many months you are from the ARR the next round expects.",
        ]} />
      </Part>
    </>
  )
}
