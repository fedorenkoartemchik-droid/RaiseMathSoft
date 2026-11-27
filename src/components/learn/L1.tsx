// Lesson 1: Should you raise, and how much? Four numbers from the founder drive stage, runway, timing, round size and
// what it costs; two real European rounds check the result.
import { useState } from "react"
import { LESSON1_QUIZ, REAL_ROUNDS, STAGE_FOR, VERDICT_TEXT, raiseNeeded, roundMath, runwayCheck, stageFor, type Built } from "@/lib/lessons"
import { LESSON1_QUIZ_ES, REAL_ROUNDS_ES, STAGE_ES, VERDICT_ES } from "@/lib/lessons-es"
import { useLang } from "@/lib/i18n"
import { CaseCard, Field, Formula, Grid, P, Part, Quiz, Ref, Remember, Verdict, Waiting, Working, eur, fx, num, pct } from "./kit"

export type LessonSeed = { cash: number; spend: number; revenue: number }

export function L1({ seed }: { seed?: LessonSeed }) {
  const { es, t } = useLang()
  const [cashS, setCash] = useState(seed ? String(Math.round(seed.cash)) : "")
  const [spendS, setSpend] = useState(seed ? String(Math.round(seed.spend)) : "")
  const [revS, setRev] = useState(seed ? String(Math.round(seed.revenue)) : "")
  const [built, setBuilt] = useState<Built | null>(null)
  const [plannedS, setPlanned] = useState("")
  const [monthsN, setMonths] = useState(24)
  const [preS, setPre] = useState("")

  const cash = num(cashS), spend = num(spendS), revenue = num(revS) ?? 0
  const ready = cash !== null && spend !== null && built !== null
  const st = built ? stageFor(built) : null
  const rc = ready ? runwayCheck(cash!, spend!, revenue) : null
  const planned = num(plannedS) ?? spend ?? 0
  const rn = ready ? raiseNeeded(monthsN, planned, revenue, cash!) : null
  const pre = num(preS) !== null ? num(preS)! * 1e6 : st?.pre ?? 0
  const cost = rn && rn.raise > 0 ? roundMath(pre, rn.raise) : null
  const vt = rc ? { ...VERDICT_TEXT[rc.verdict], ...(es ? VERDICT_ES[rc.verdict] : {}) } : null
  const stx = st && es ? { ...st, ...STAGE_ES[st.built] } : st
  const stageWord = st?.built === "paying" ? "seed" : "pre-seed"

  return (
    <>
      <Part n={1} title={t("Your numbers", "Tus números")}>
        {seed && <p className="text-[14px] text-muted-foreground">{t("Filled in from your plan in the tool. Change anything.", "Rellenado con tu plan de la herramienta. Cambia lo que quieras.")}</p>}
        <Grid>
          <Field label={t("Cash in the bank", "Caja en el banco")} hint={t("What you have today.", "Lo que tienes hoy.")} value={cashS} set={setCash} />
          <Field label={t("Monthly spend", "Gasto mensual")} hint={t("Everything going out: salaries, tools, rent.", "Todo lo que sale: sueldos, herramientas, alquiler.")} value={spendS} set={setSpend} />
          <Field label={t("Monthly revenue", "Ingresos mensuales")} hint={t("Money coming in. 0 if none yet.", "Dinero que entra. 0 si aún no hay.")} value={revS} set={setRev} />
        </Grid>
        <div className="grid gap-2">
          <span className="text-[14px] font-semibold">{t("What have you built so far?", "¿Qué has construido hasta ahora?")}</span>
          <div className="flex flex-wrap gap-2">
            {STAGE_FOR.map(s => (
              <button key={s.built} type="button" aria-pressed={built === s.built} onClick={() => { setBuilt(s.built); setPre("") }}
                className={`rounded-full border px-4 py-2 text-[14px] font-medium ${built === s.built ? "border-foreground bg-ink text-ink-fg" : "rm-item border-line bg-card"}`}>{es ? STAGE_ES[s.built].label : s.label}</button>
            ))}
          </div>
        </div>
      </Part>

      <Part n={2} title={t("Your stage", "Tu fase")}>
        {!st || !stx ? <Waiting /> : (
          <div className="grid gap-3 rounded-[20px] bg-card p-5 lift">
            <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-muted-foreground">{t("You are at", "Estás en")}</span>
            <b className="text-[26px] tracking-[-0.02em]">{stx.stage}</b>
            <dl className="grid gap-2 text-[15px] leading-relaxed">
              <div><dt className="inline font-semibold">{t("What investors want to see: ", "Lo que quieren ver los inversores: ")}</dt><dd className="inline text-muted-foreground">{stx.want}</dd></div>
              {st.built !== "idea" && <div><dt className="inline font-semibold">{t("Typical round in Europe: ", "Ronda típica en Europa: ")}</dt><dd className="inline text-muted-foreground">{st.built === "paying" ? t("$1–4M at seed", "de 1 a 4 M$ en seed") : t("up to $1M at pre-seed", "hasta 1 M$ en pre-seed")}<Ref id="dealroom" /></dd></div>}
              <div><dt className="inline font-semibold">{t("What the next round must prove: ", "Lo que tiene que demostrar la próxima ronda: ")}</dt><dd className="inline text-muted-foreground">{stx.next}</dd></div>
            </dl>
            {st.built !== "paying" && <p className="text-[13px] text-muted-foreground">{t("A common test for pre-seed: no product beyond a first version, and no venture fund among the owners yet.", "Una prueba habitual del pre-seed: nada más que una primera versión del producto y ningún fondo de capital riesgo entre los socios todavía.")}<Ref id="equidamDef" /></p>}
          </div>
        )}
      </Part>

      <Part n={3} title={t("How long your money lasts", "Cuánto te dura el dinero")}>
        <Formula eq={t("Net burn = Monthly spend − Monthly revenue", "Consumo neto = Gasto mensual − Ingresos mensuales")} parts={[[t("Net burn", "Consumo neto"), t("What you actually lose each month", "Lo que pierdes de verdad cada mes (net burn)")]]} />
        <Formula eq={t("Runway = Cash ÷ Net burn", "Runway = Caja ÷ Consumo neto")} parts={[["Runway", t("Months until the bank account hits zero if nothing changes", "Meses hasta que la cuenta llega a cero si nada cambia")]]} />
        {!rc ? <Waiting /> : (
          <>
            <Working lines={rc.net > 0 ? [
              <>{t("Net burn", "Consumo neto")} = {eur(spend!)} − {eur(revenue)} = {eur(rc.net)} {t("a month", "al mes")}</>,
              <>Runway = {eur(cash!)} ÷ {eur(rc.net)} = {fx(rc.runway, 1)} {t("months", "meses")}</>,
            ] : [<>{t("Net burn", "Consumo neto")} = {eur(spend!)} − {eur(revenue)} = {eur(rc.net)}: {t("revenue covers spend", "los ingresos cubren el gasto")}</>]} />
            <Verdict tone={vt!.tone} title={vt!.title}>{vt!.body}{rc.verdict !== "profitable" && <Ref id="crv" />}</Verdict>
          </>
        )}
      </Part>

      <Part n={4} title={t("How much to raise", "Cuánto levantar")}>
        <Formula eq={t("Raise = Months × Planned net burn − Cash today", "Ronda = Meses × Consumo neto previsto − Caja hoy")} parts={es ? [
          ["Meses", "Cuánto tiempo debe sostenerte la ronda"],
          ["Consumo neto previsto", "Lo que perderás cada mes tras la ronda: el gasto cuando contrates, menos los ingresos"],
          ["Caja hoy", "Lo que ya tienes se resta"],
        ] : [
          ["Months", "How long the round should carry you"],
          ["Planned net burn", "What you'll lose each month after the round: spend once you hire, minus revenue"],
          ["Cash today", "What you already have counts toward it"],
        ]} />
        {es
          ? <P muted>Por qué 24 meses: una ronda debería financiar de 18 a 24 meses y llevarte a un hito claro.<Ref id="crv" /> Además, las rondas están cada vez más separadas: en Carta, la mediana entre seed y Serie A fue de 2,1 años en 2024<Ref id="carta24" /> y de 1,9 años a finales de 2025.<Ref id="carta25" /></P>
          : <P muted>Why 24 months: a round should fund 18 to 24 months and reach a clear milestone.<Ref id="crv" /> Rounds are also getting further apart: the median gap from seed to Series A on Carta was 2.1 years in 2024<Ref id="carta24" /> and 1.9 years by late 2025.<Ref id="carta25" /></P>}
        <Grid cols={2}>
          <Field label={t("Monthly spend after the round", "Gasto mensual tras la ronda")} hint={t("Leave empty to keep today's spend. Most founders spend more once they hire.", "Déjalo vacío para mantener el gasto de hoy. La mayoría gasta más cuando contrata.")} value={plannedS} set={setPlanned} placeholder={spend !== null ? String(Math.round(spend)) : "0"} />
          <label className="grid content-start gap-1.5">
            <span className="text-[14px] font-semibold">{t("Months to fund", "Meses a financiar")}: {monthsN}</span>
            <input type="range" min={12} max={30} step={1} value={monthsN} onChange={e => setMonths(+e.target.value)} className="mt-3 w-full accent-[hsl(var(--brand-blue))]" />
            <span className="text-[13px] text-muted-foreground">{t("18 to 24 is the usual range.", "Lo habitual es de 18 a 24.")}</span>
          </label>
        </Grid>
        {!rn ? <Waiting /> : rn.net === 0 ? (
          <p className="rounded-[20px] bg-ok-soft p-5 text-[15px]">{t(`Your revenue covers the planned spend, so you don't need a round to get through ${monthsN} months.`, `Tus ingresos cubren el gasto previsto, así que no necesitas una ronda para aguantar ${monthsN} meses.`)}</p>
        ) : (
          <Working lines={[
            <>{t("Planned net burn", "Consumo neto previsto")} = {eur(planned)} − {eur(revenue)} = {eur(rn.net)} {t("a month", "al mes")}</>,
            <>{monthsN} {t("months", "meses")} × {eur(rn.net)} = {eur(rn.total)}</>,
            <>{t("Raise", "Ronda")} = {eur(rn.total)} − {eur(cash!)} {t("cash today", "de caja hoy")} = <b>{eur(rn.raise)}</b></>,
          ]}>
            <p className="text-[13px] leading-relaxed text-muted-foreground">{t("Revenue is held flat on purpose: if it grows, you get extra months. If it doesn't, you're still covered.", "Los ingresos se mantienen planos a propósito: si crecen, ganas meses. Si no, sigues cubierto.")}</p>
          </Working>
        )}
      </Part>

      <Part n={5} title={t("What it will cost you", "Lo que te va a costar")}>
        <Formula eq={t("Dilution = Raise ÷ (Pre-money + Raise)", "Dilución = Ronda ÷ (Pre-money + Ronda)")} parts={[["Pre-money", t("What investors say your company is worth before their money goes in", "Lo que los inversores dicen que vale tu empresa antes de que entre su dinero")], [t("Dilution", "Dilución"), t("The share of your company you give to the new investors", "La parte de tu empresa que cedes a los nuevos inversores")]]} />
        {!cost || !st ? (rn && rn.raise === 0 ? <p className="rounded-[20px] bg-ok-soft p-5 text-[15px]">{t("You don't need to raise for this plan, so there's nothing to give away.", "Con este plan no necesitas levantar, así que no cedes nada.")}</p> : <Waiting />) : (
          <>
            <div className="max-w-xs">
              <Field label={t("Pre-money valuation (€M)", "Valoración pre-money (M€)")} unit="" value={preS} set={setPre} placeholder={fx(st.pre / 1e6, 1)}
                hint={t("Starts at the European median for your stage. Use yours if you have an offer.", "Empieza en la mediana europea de tu fase. Pon la tuya si tienes una oferta.")} />
              <p className="mt-1 text-[13px] text-muted-foreground">{t("Medians in early 2025: €2.4M at pre-seed, €5.6M at seed.", "Medianas a principios de 2025: 2,4 M€ en pre-seed y 5,6 M€ en seed.")}<Ref id="pitchbook" /></p>
            </div>
            <Working lines={[
              <>Post-money = {eur(pre)} + {eur(rn!.raise)} = {eur(cost.post)}</>,
              <>{t("Dilution", "Dilución")} = {eur(rn!.raise)} ÷ {eur(cost.post)} = {pct(cost.dilution)}</>,
              <>{t("If you own 100% today, you keep", "Si hoy tienes el 100 %, te quedas con el")} {pct(cost.after)}</>,
            ]}>
              {(() => {
                const [lo, hi] = st.band, over = cost.dilution > hi, under = cost.dilution < lo, range = `${pct(lo, 0)}–${pct(hi, 0)}`
                return <p className={`text-[15px] leading-relaxed ${over ? "text-bad" : "text-foreground"}`}>
                  {over ? t(`That's more than most ${stageWord} rounds sell (${range}). Raise less, or prove more first so the price goes up.`, `Es más de lo que ceden la mayoría de rondas ${stageWord} (${range}). Levanta menos, o demuestra más antes para que suba el precio.`)
                    : under ? t(`That's less than most ${stageWord} rounds sell (${range}). Check the round is big enough to reach your milestone.`, `Es menos de lo que ceden la mayoría de rondas ${stageWord} (${range}). Comprueba que la ronda basta para llegar a tu hito.`)
                    : t(`That's within the usual range for ${stageWord} (${range}).`, `Está dentro del rango habitual en ${stageWord} (${range}).`)}<Ref id="altoira" />
                </p>
              })()}
            </Working>
          </>
        )}
      </Part>

      <Part n={6} title={t("Two real European rounds", "Dos rondas europeas reales")}>
        <P>{t("Both raised by crowdfunding, so their pitches and prices were public.", "Las dos levantaron por crowdfunding, así que su pitch y su precio fueron públicos.")}</P>
        <div className="grid gap-3 md:grid-cols-2">
          {REAL_ROUNDS.map(r => {
            const m = roundMath(r.pre, r.raise), x = es ? { ...r, ...REAL_ROUNDS_ES[r.name] } : r
            return <CaseCard key={r.name} name={r.name} src={r.src} sub={`${x.what} · ${x.stage} · ${x.when}`} note={x.note} lines={[
              <>{t("Raised", "Levantó")} {eur(r.raise, r.ccy)} {t("at", "con")} {eur(r.pre, r.ccy)} pre-money</>,
              <>Post-money = {eur(m.post, r.ccy)}</>,
              <>{t("Dilution", "Dilución")} = {eur(r.raise, r.ccy)} ÷ {eur(m.post, r.ccy)} = <b>{pct(m.dilution)}</b></>,
            ]} />
          })}
        </div>
        <P>{t("Disco gave away under 4% because it raised little. Impossibrew raised about eight times more and still gave away under 10%: with real revenue behind it, it got a much higher price. The more you've proven, the less each euro you raise costs you.", "Disco cedió menos del 4 % porque levantó poco. Impossibrew levantó unas ocho veces más y aun así cedió menos del 10 %: con ingresos reales detrás, consiguió un precio mucho más alto. Cuanto más has demostrado, menos te cuesta cada euro que levantas.")}</P>
      </Part>

      <Part n={7} title={t("Check yourself", "Ponte a prueba")}><Quiz quiz={es ? LESSON1_QUIZ_ES : LESSON1_QUIZ} /></Part>

      <Part n={8} title={t("What to remember", "Lo que debes recordar")}>
        <Remember items={es ? [
          "Runway = caja ÷ (gasto − ingresos). Empieza a levantar cuando te queden de 12 a 18 meses.",
          "Levanta lo suficiente para 18 a 24 meses y un hito claro, contando la caja que ya tienes.",
          "Dilución = ronda ÷ post-money. Demostrar más sube tu precio, así que cada euro te cuesta menos.",
        ] : [
          "Runway = cash ÷ (spend − revenue). Start raising with 12 to 18 months left.",
          "Raise enough for 18 to 24 months and a clear milestone, counting the cash you already have.",
          "Dilution = raise ÷ post-money. Proof raises your price, so each euro costs you less.",
        ]} />
      </Part>
    </>
  )
}
