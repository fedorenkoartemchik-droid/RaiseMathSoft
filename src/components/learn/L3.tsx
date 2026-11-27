// Lesson 3: What valuation can you ask for? Where the number comes from, what different prices cost the founder,
// priced rounds vs post-money SAFEs, and Placed App's six published prices as the real case.
import { useState } from "react"
import { roundMath, safeOwnership } from "@/lib/lessons"
import { L3_QUIZ, PLACED_ROUNDS } from "@/lib/lesson-content"
import { Bars, CaseCard, Field, Formula, Grid, P, Part, Quiz, Ref, Remember, Waiting, Working, eur, num, pct } from "./kit"

export function L3() {
  const [raiseS, setRaise] = useState(""), [stage, setStage] = useState<"preseed" | "seed">("preseed")
  const [capS, setCap] = useState(""), [maxS, setMax] = useState("")
  const raise = num(raiseS)
  const median = stage === "seed" ? 5_600_000 : 2_400_000
  const prices = [0.5, 1, 1.5, 2].map(k => median * k)
  const cap = num(capS) !== null ? num(capS)! * 1e6 : median + (raise ?? 0)
  const maxSell = num(maxS) !== null ? num(maxS)! / 100 : null
  const may21 = PLACED_ROUNDS[2], dec22 = PLACED_ROUNDS[3]

  return (
    <>
      <Part n={1} title="Your round">
        <Grid cols={3}>
          <Field label="How much you want to raise" value={raiseS} set={setRaise} />
          <label className="grid content-start gap-1.5">
            <span className="text-[14px] font-semibold">Your stage</span>
            <div className="flex gap-2">
              {(["preseed", "seed"] as const).map(s => (
                <button key={s} type="button" aria-pressed={stage === s} onClick={() => setStage(s)}
                  className={`rounded-full border px-4 py-2 text-[14px] font-medium ${stage === s ? "border-foreground bg-ink text-ink-fg" : "rm-item border-line bg-card"}`}>{s === "seed" ? "Seed" : "Pre-seed"}</button>
              ))}
            </div>
          </label>
          <Field label="Most you'd sell" unit="%" after value={maxS} set={setMax} placeholder="20" hint="Your own limit for this round." />
        </Grid>
      </Part>

      <Part n={2} title="Where the number comes from">
        <P>At pre-seed and seed there's no formula that gives "the" valuation. Investors compare you with similar rounds, then adjust for team, market and what you've proven. So start from the market: in Europe the median pre-money was €2.4M at pre-seed and €5.6M at seed in early 2025.<Ref id="pitchbook" /></P>
        {raise === null ? <Waiting what="Enter how much you want to raise to see what different prices cost you." /> : (
          <>
            <Bars max={1} fmt={v => pct(v)} rows={prices.map((p, i) => ({ label: `${eur(p)} pre${i === 1 ? " (median)" : ""}`, v: roundMath(p, raise).dilution, tone: i === 1 ? "bg-brand-blue" : "bg-navy/40" }))} />
            <Working lines={[
              <>At the median: {eur(raise)} ÷ ({eur(median)} + {eur(raise)}) = {pct(roundMath(median, raise).dilution)} sold</>,
              <>At half the median: {pct(roundMath(median / 2, raise).dilution)} sold. At double: {pct(roundMath(median * 2, raise).dilution)}</>,
              ...(maxSell ? [<>To sell no more than {pct(maxSell, 0)}, you need a post-money of at least {eur(raise)} ÷ {pct(maxSell, 0)} = {eur(raise / maxSell)}, so a pre-money of {eur(raise / maxSell - raise)}</>] : []),
            ]} />
          </>
        )}
      </Part>

      <Part n={3} title="Priced round or SAFE?">
        <P>In a priced round you agree a valuation and issue shares now. With a SAFE, the investor pays now and gets shares later, at a price capped by the valuation cap. Today's standard SAFE uses a post-money cap, which makes the maths simple.<Ref id="ycsafe" /></P>
        <Formula eq="SAFE ownership = Investment ÷ Post-money valuation cap" parts={[
          ["Valuation cap", "The highest valuation the SAFE converts at. Post-money: it already includes the SAFE money"],
          ["Ownership", "Fixed the day you sign. Each new SAFE dilutes the founders, not the earlier SAFEs; all of them are diluted by the next priced round"],
        ]} />
        {raise === null ? <Waiting what="Enter how much you want to raise in part 1." /> : (
          <>
            <div className="max-w-xs"><Field label="Post-money cap (€M)" unit="" value={capS} set={setCap} placeholder={String(+(cap / 1e6).toFixed(2))} hint="Starts at the median pre-money plus your raise." /></div>
            <Working lines={[<>{eur(raise)} ÷ {eur(cap)} cap = {pct(safeOwnership(raise, cap))} once it converts</>]} />
          </>
        )}
      </Part>

      <Part n={4} title="A real company: Placed App">
        <P>A London hospitality-jobs app that raised on Seedrs several times, so every price is public.<Ref id="placed1" /><Ref id="placed3" /> Its pre-money valuation at each round:</P>
        <Bars max={dec22.pre} fmt={v => eur(v, "£")} rows={PLACED_ROUNDS.map(r => ({ label: r.raise ? r.label : `Earlier round, ${eur(r.pre, "£")}`, v: r.pre }))} />
        <div className="grid gap-3 md:grid-cols-2">
          {[may21, dec22].map(r => {
            const m = roundMath(r.pre, r.raise!)
            return <CaseCard key={r.label} name={`Placed App, ${r.label}`} src="placed1" sub={`Pre-money ${eur(r.pre, "£")}`} lines={[
              <>Raised {eur(r.raise!, "£")}</>,
              <>Dilution = {eur(r.raise!, "£")} ÷ {eur(m.post, "£")} = <b>{pct(m.dilution, 2)}</b></>,
              <>Campaign page says: {pct(r.sold!, 2)} offered</>,
            ]} />
          })}
        </div>
        <P>The price more than doubled between 2021 and 2022. Its backers in 2022 pointed to strong growth through the pandemic and several enterprise clients.<Ref id="placedTech" /> That's what moves a valuation: proof, not asking for more.</P>
      </Part>

      <Part n={5} title="Check yourself"><Quiz quiz={L3_QUIZ} /></Part>

      <Part n={6} title="What to remember">
        <Remember items={[
          "Early valuations come from comparison: start from your stage's median, then argue up with proof.",
          "Work backwards from the most you'll sell: post-money = raise ÷ share sold.",
          "Post-money SAFE: ownership = investment ÷ cap. SAFEs add up, and the next round dilutes them all.",
        ]} />
      </Part>
    </>
  )
}
