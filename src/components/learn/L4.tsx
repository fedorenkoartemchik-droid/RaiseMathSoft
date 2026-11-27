// Lesson 4: Who will own what after a few rounds? A cap table across three rounds with the option pool topped up
// before each one, checked against Carta's medians and Placed App's two published rounds.
import { useState } from "react"
import { capTable, type CapRound } from "@/lib/lessons"
import { CARTA_OWNERSHIP, L4_QUIZ, PLACED_ROUNDS } from "@/lib/lesson-content"
import { Bars, CaseCard, Field, Formula, P, Part, Quiz, Ref, Remember, Waiting, eur, num, pct } from "./kit"

const NAMES = ["Pre-seed", "Seed", "Series A"] as const
const TONE: Record<string, string> = { Founders: "bg-brand-blue", "Option pool": "bg-ok", "Pre-seed investors": "bg-navy/30", "Seed investors": "bg-navy/50", "Series A investors": "bg-navy/80" }

export function L4() {
  const [v, setV] = useState<Record<string, string>>({ "Seed-pool": "12", "Series A-pool": "12" })
  const set = (k: string) => (x: string) => setV(o => ({ ...o, [k]: x }))
  const rounds: CapRound[] = NAMES.map(n => ({ name: n, raise: (num(v[`${n}-raise`] ?? "") ?? 0) * 1e6, pre: (num(v[`${n}-pre`] ?? "") ?? 0) * 1e6, pool: (num(v[`${n}-pool`] ?? "") ?? 0) / 100 }))
    .filter(r => r.raise > 0 && r.pre > 0)
  const table = rounds.length ? capTable(rounds) : null
  const last = table?.[table.length - 1]
  const keys = last ? ["Founders", "Option pool", ...Object.keys(last.holdings).filter(k => k !== "Founders" && k !== "Option pool")] : []
  const [may21, dec22] = [PLACED_ROUNDS[2], PLACED_ROUNDS[3]]
  const kept = (1 - may21.sold!) * (1 - dec22.sold!)

  return (
    <>
      <Part n={1} title="Your rounds">
        <P muted>Fill in the rounds you expect, in €M. Leave a round empty to skip it. The pool is the share of the company set aside for staff after that round; 12% at seed is the median on Carta.<Ref id="cartaFull" /></P>
        <div className="grid gap-3 md:grid-cols-3">
          {NAMES.map(n => (
            <div key={n} className="grid content-start gap-3 rounded-[20px] bg-card p-4 lift">
              <b className="text-[16px]">{n}</b>
              <Field label="Raise (€M)" unit="" value={v[`${n}-raise`] ?? ""} set={set(`${n}-raise`)} />
              <Field label="Pre-money (€M)" unit="" value={v[`${n}-pre`] ?? ""} set={set(`${n}-pre`)} />
              <Field label="Option pool after" unit="%" after value={v[`${n}-pool`] ?? ""} set={set(`${n}-pool`)} placeholder="0" />
            </div>
          ))}
        </div>
      </Part>

      <Part n={2} title="How a round changes the table">
        <Formula eq="New investors = Raise ÷ Post-money" parts={[["Post-money", "Pre-money + raise"]]} />
        <Formula eq="Everyone else × (1 − New investors − Pool top-up)" parts={[
          ["Pool top-up", "Investors usually ask for the option pool to be topped up before their money goes in. That top-up comes out of the existing owners, mostly the founders. It's called the option pool shuffle"],
        ]} />
      </Part>

      <Part n={3} title="Your cap table">
        {!table ? <Waiting what="Fill in at least one round with a raise and a pre-money." /> : (
          <>
            <div className="overflow-x-auto rounded-[20px] bg-card p-4 lift">
              <table className="w-full min-w-[520px] text-[14px]">
                <thead><tr className="text-left text-muted-foreground"><th className="py-2 pr-3 font-medium">After</th>{keys.map(k => <th key={k} className="py-2 pr-3 text-right font-medium">{k}</th>)}</tr></thead>
                <tbody className="font-mono">
                  {table.map(r => (
                    <tr key={r.name} className="border-t border-line">
                      <td className="py-2 pr-3 font-sans font-semibold">{r.name}{r.post > 0 && <span className="ml-2 font-mono text-[12px] font-normal text-muted-foreground">{eur(r.post)} post</span>}</td>
                      {keys.map(k => <td key={k} className="py-2 pr-3 text-right">{r.holdings[k] !== undefined ? pct(r.holdings[k]) : "—"}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Bars max={1} fmt={x => pct(x)} rows={keys.map(k => ({ label: k, v: last!.holdings[k], tone: TONE[k] }))} />
          </>
        )}
      </Part>

      <Part n={4} title="How you compare">
        <P>On Carta, the median founding team owns about {pct(CARTA_OWNERSHIP.afterSeed, 0)} after its seed round<Ref id="cartaSeed" /> and about {pct(CARTA_OWNERSHIP.afterA, 0)} after Series A.<Ref id="cartaFull" /> The staff pool keeps growing: about {pct(CARTA_OWNERSHIP.poolSeed)} at seed, and by Series C it's {pct(CARTA_OWNERSHIP.poolC)}, more than the founders' {pct(CARTA_OWNERSHIP.foundersC)}.<Ref id="cartaC" /></P>
        {last && (
          <Bars max={1} fmt={x => pct(x)} rows={[
            { label: `You, after ${last.name}`, v: last.holdings.Founders },
            { label: "Carta, after seed", v: CARTA_OWNERSHIP.afterSeed, tone: "bg-navy/40" },
            { label: "Carta, after Series A", v: CARTA_OWNERSHIP.afterA, tone: "bg-navy/40" },
          ]} />
        )}
      </Part>

      <Part n={5} title="A real company: Placed App">
        <CaseCard name="Placed App" src="placed1" sub="Hospitality jobs app, London · two published rounds" lines={[
          <>May 2021: sold {pct(may21.sold!, 2)} for {eur(may21.raise!, "£")}</>,
          <>Dec 2022: sold {pct(dec22.sold!, 2)} for {eur(dec22.raise!, "£")}</>,
          <>Earlier owners keep (1 − {pct(may21.sold!, 2)}) × (1 − {pct(dec22.sold!, 2)}) = <b>{pct(kept)}</b></>,
        ]} note="Two rounds took a third of what the earlier owners held, and that's before counting any option pool. Dilution multiplies round after round." />
      </Part>

      <Part n={6} title="Check yourself"><Quiz quiz={L4_QUIZ} /></Part>

      <Part n={7} title="What to remember">
        <Remember items={[
          "Each round: investors get raise ÷ post-money; everyone else is scaled down by the same factor.",
          "A pool created before the round comes out of the founders. Negotiate its size.",
          "Median founding teams own about 56% after seed and 36% after Series A. Plan for it.",
        ]} />
      </Part>
    </>
  )
}
