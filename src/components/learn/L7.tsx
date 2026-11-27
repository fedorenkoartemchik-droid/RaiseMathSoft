// Lesson 7: What will the money buy? The round split into monthly lines, how many months it covers, and whether the
// milestone lands with enough time left to raise again. Kaldi and Placed App show milestone-led use of funds.
import { useState } from "react"
import { fundsPlan, roundMath } from "@/lib/lessons"
import { KALDI, L7_QUIZ, PLACED_ROUNDS } from "@/lib/lesson-content"
import { Bars, CaseCard, Field, Formula, Grid, P, Part, Quiz, Ref, Remember, Verdict, Waiting, Working, eur, num, pct } from "./kit"

const LINES = ["Team (salaries and employer tax)", "Marketing and sales", "Product and tools", "Office and everything else"]

export function L7() {
  const [raiseS, setRaise] = useState(""), [cashS, setCash] = useState(""), [revS, setRev] = useState(""), [msS, setMs] = useState("")
  const [l, setL] = useState<string[]>(LINES.map(() => ""))
  const raise = num(raiseS), cash = num(cashS) ?? 0, revenue = num(revS) ?? 0, milestone = num(msS)
  const lines = LINES.map((name, i) => ({ name, monthly: num(l[i]) ?? 0 }))
  const ready = raise !== null && milestone !== null && lines.some(x => x.monthly > 0)
  const f = ready ? fundsPlan({ raise: raise!, cash, revenue, lines, milestone: milestone! }) : null
  const kaldi = roundMath(KALDI.pre, KALDI.target), dec22 = PLACED_ROUNDS[3]

  return (
    <>
      <Part n={1} title="Your plan">
        <Grid cols={4}>
          <Field label="Round size" value={raiseS} set={setRaise} />
          <Field label="Cash you'll still have" value={cashS} set={setCash} placeholder="0" />
          <Field label="Monthly revenue" value={revS} set={setRev} placeholder="0" />
          <Field label="Months to your milestone" unit="" value={msS} set={setMs} hint="The proof the next round needs." />
        </Grid>
        <P muted>What you'll spend each month after the round:</P>
        <Grid cols={4}>
          {LINES.map((name, i) => <Field key={name} label={name} value={l[i]} set={x => setL(a => a.map((y, j) => j === i ? x : y))} />)}
        </Grid>
      </Part>

      <Part n={2} title="How far the money goes">
        <Formula eq="Months covered = (Round + Cash) ÷ (Monthly spend − Revenue)" parts={[["Revenue", "Kept flat on purpose: growth then gives you extra months instead of a gap"]]} />
        <Formula eq="Months left = Months covered − Months to milestone" parts={[["Months left", "Your time to raise the next round once you've hit the milestone"]]} />
        {!f ? <Waiting /> : (
          <>
            <Working lines={[
              <>Monthly spend = {lines.filter(x => x.monthly > 0).map(x => eur(x.monthly)).join(" + ")} = {eur(f.spend)}</>,
              <>Net burn = {eur(f.spend)} − {eur(revenue)} = {eur(f.net)}</>,
              <>Months covered = ({eur(raise!)} + {eur(cash)}) ÷ {eur(f.net)} = {isFinite(f.covers) ? f.covers.toFixed(1) : "all of them"}</>,
              <>Months left after the milestone = {isFinite(f.left) ? f.left.toFixed(1) : "plenty"}</>,
            ]} />
            <Verdict tone={f.left >= 12 ? "ok" : f.left >= 6 ? "warn" : "bad"} title={f.left >= 12 ? "Enough time to raise again" : f.left >= 6 ? "Tight" : f.left >= 0 ? "Too tight" : "The money runs out before the milestone"}>
              {f.left >= 12 ? "You reach the milestone with at least 12 months left, the window to open your next round." : "Open the next round with 12 to 18 months left. Trim the plan, raise more, or pick a closer milestone."}<Ref id="crv" />
            </Verdict>
            <Bars max={1} fmt={x => pct(x, 0)} rows={f.split.filter(x => x.monthly > 0).map(x => ({ label: x.name, v: x.share }))} />
          </>
        )}
      </Part>

      <Part n={3} title="Two real use-of-funds statements">
        <div className="grid gap-3 md:grid-cols-2">
          <CaseCard name="Kaldi" src="kaldi" sub="Round-up savings app, UK · Crowdcube, Feb 2024" lines={[
            <>Target: {eur(KALDI.target, "£")} at {eur(KALDI.pre, "£")} pre-money</>,
            <>Dilution = {eur(KALDI.target, "£")} ÷ {eur(kaldi.post, "£")} = {pct(kaldi.dilution)}</>,
            <>Use of funds: finish the app build</>,
          ]} note="One milestone, easy for investors to check." />
          <CaseCard name="Placed App" src={["placedUse", "placed1"]} sub="Hospitality jobs app, UK · Dec 2022" lines={[
            <>Raised {eur(dec22.raise!, "£")} at {eur(dec22.pre, "£")} pre-money</>,
            <>Use of funds: develop its software, launch new features, grow the team</>,
          ]} note="Broader: fine for a bigger round, but each line still needs a cost and a result." />
        </div>
        <P>A good use-of-funds slide is the plan above in one picture: what each euro buys, every month, and the milestone it buys you.</P>
      </Part>

      <Part n={4} title="Check yourself"><Quiz quiz={L7_QUIZ} /></Part>

      <Part n={5} title="What to remember">
        <Remember items={[
          "Split the round into monthly lines; most early money goes to the team.",
          "Months covered = (round + cash) ÷ net burn, with revenue kept flat.",
          "Reach the milestone with 12+ months left, so you raise from strength.",
        ]} />
      </Part>
    </>
  )
}
