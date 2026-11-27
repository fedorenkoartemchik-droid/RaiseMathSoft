// The Spanish funding planner: an equity round, the ENISA loan it unlocks, and a Neotec grant, worked line by line
// on the founder's numbers. Used in the tool (Raise → Public money) and inside Learn lesson 9.
import { useState } from "react"
import { AUTOPILOT, L9_SOURCES } from "@/lib/lesson-content"
import { ENISA_LINES, ENISA_TERMS, EURIBOR_OCT_2026, NEOTEC, bestLine, enisaCost, fundingStack, neotecGrant } from "@/lib/funding-stack"
import { useLang } from "@/lib/i18n"
import { RULES, checkedLabel, type RuleId } from "@/lib/funding-rules"
import { FundingLead } from "./FundingLead"
import { Bars, Field, Grid, P, Ref, SourceList, SourcesProvider, Verdict, Waiting, Working, eur, fx, num, pct } from "./learn/kit"

function Toggle({ label, value, set }: { label: string; value: boolean; set: (v: boolean) => void }) {
  const { t } = useLang()
  const yes = t("Yes", "Sí"), no = "No"
  return (
    <div className="grid content-start gap-1.5">
      <span className="text-[14px] font-semibold">{label}</span>
      <div className="flex gap-2">
        {[true, false].map(v => (
          <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => set(v)}
            className={`rounded-full border px-4 py-2 text-[14px] font-medium ${value === v ? "border-foreground bg-ink text-ink-fg" : "rm-item border-line bg-card"}`}>{v ? yes : no}</button>
        ))}
      </div>
    </div>
  )
}

/** One small line under a section: when its rules were last checked, and the source of each, as links. Shown even
 *  with SHOW_SOURCES off: one line per section, not [n] markers, so a founder can see the rules are current. */
export function RuleSources({ ids }: { ids: RuleId[] }) {
  const { es, t } = useLang()
  const rules = ids.map(id => RULES[id])
  const latest = rules.reduce((a, r) => (r.checked < a ? r.checked : a), rules[0].checked)
  return (
    <p className="text-[12px] leading-relaxed text-muted-foreground" data-testid="rule-sources">
      <span className="font-semibold text-foreground/80">{t("Checked", "Revisado")} {checkedLabel(latest, es)}</span>
      {rules.map((r, i) => (
        <span key={ids[i]}>
          {" · "}{es ? r.es : r.en}: <a href={r.source.url} target="_blank" rel="noreferrer" className="text-brand-blue underline-offset-2 hover:underline">{r.source.name}&nbsp;↗</a>
          {r.note && <> ({es ? r.note.es : r.note.en})</>}
        </span>
      ))}
    </p>
  )
}

export function FundingPlanner() {
  const { es, t } = useLang()
  const [ageS, setAge] = useState(""), [capS, setCap] = useState(""), [ownS, setOwn] = useState("")
  const [eqS, setEq] = useState(""), [preS, setPre] = useState(""), [budS, setBud] = useState(""), [burnS, setBurn] = useState("")
  const [young, setYoung] = useState(true), [tech, setTech] = useState(true), [phd, setPhd] = useState(false)
  const age = num(ageS), capital = num(capS) ?? 0, own = num(ownS), equity = num(eqS) ?? 0, pre = (num(preS) ?? 0) * 1e6
  const budget = num(budS) ?? 0, burn = num(burnS)
  const line = bestLine({ young, ageMonths: age ?? 0, ownFunds: (own ?? 0) + equity })
  const L = ENISA_LINES[line]
  const ready = age !== null && own !== null
  const neo = ready ? neotecGrant({ ageMonths: age!, capital, tech, budget, phd }) : null
  const st = ready ? fundingStack({ equity, pre, ownFunds: own!, line, neotec: neo!.grant }) : null
  const cost = st ? enisaCost(st.after.amount) : null

  return (
    <div className="grid gap-6">
      <Grid cols={4}>
        <Field label={t("Company age (months)", "Antigüedad de la empresa (meses)")} unit="" value={ageS} set={setAge} hint={t("Since it was incorporated.", "Desde su constitución.")} />
        <Field label={t("Share capital", "Capital social")} value={capS} set={setCap} />
        <Field label={t("Own funds today", "Fondos propios hoy")} value={ownS} set={setOwn} hint={t("Fondos propios: capital and reserves, minus losses so far.", "Capital y reservas, menos las pérdidas acumuladas.")} />
        <Field label={t("Monthly net burn", "Consumo neto mensual")} value={burnS} set={setBurn} placeholder={t("optional", "opcional")} />
      </Grid>
      <Grid cols={4}>
        <Field label={t("Equity round you plan", "Ronda de capital prevista")} value={eqS} set={setEq} placeholder="0" />
        <Field label={t("Its pre-money (€M)", "Su pre-money (M€)")} unit="" value={preS} set={setPre} placeholder="0" />
        <Field label={t("Neotec project budget", "Presupuesto del proyecto Neotec")} value={budS} set={setBud} placeholder="0" hint={t("R&D project, €175k–€750k.", "Proyecto de I+D, de 175.000 € a 750.000 €.")} />
        <div />
      </Grid>
      <div className="flex flex-wrap gap-6">
        {ENISA_LINES.jovenes.listed && <Toggle label={t("Founders under 40 hold the majority?", "¿Los fundadores menores de 40 tienen la mayoría?")} value={young} set={setYoung} />}
        <Toggle label={t("Technology-based, with an R&D project?", "¿Base tecnológica, con un proyecto de I+D?")} value={tech} set={setTech} />
        <Toggle label={t("Hiring a PhD for it?", "¿Contratas a un doctor para él?")} value={phd} set={setPhd} />
      </div>

      {!st || !neo || !cost ? <Waiting what={t("Fill in company age and own funds to start. Everything else is optional.", "Rellena la antigüedad y los fondos propios para empezar. Lo demás es opcional.")} /> : (
        <>
          <div className="grid gap-3">
            <b className="text-[18px] tracking-[-0.02em]">1 · {t("ENISA loan, line", "Préstamo ENISA, línea")} {L.name}</b>
            {es
              ? <P muted>La línea principal de ENISA, Startups y Pymes, presta de 25.000 € a 1,5 M€, con fondos propios al menos iguales al préstamo.<Ref id="enisaLines" /> {ENISA_LINES.jovenes.listed ? <> Los fundadores menores de 40 con una empresa de menos de 2 años pueden usar en su lugar Jóvenes Emprendedores: hasta 75.000 €, con fondos propios de solo el 50 % del préstamo.<Ref id="enisaYoung" /> Elegimos la que más te presta.</> : <> La antigua línea Jóvenes Emprendedores ya no aparece entre las líneas de ENISA, así que no la contamos.</>}</P>
              : <P muted>ENISA's main line, Startups y Pymes, lends €25k to €1.5M, with own funds at least equal to the loan.<Ref id="enisaLines" /> {ENISA_LINES.jovenes.listed ? <> Founders under 40 with a company under 2 years old can use Jóvenes Emprendedores instead: up to €75k, with own funds of only 50% of the loan.<Ref id="enisaYoung" /> We pick whichever lends you more.</> : <> The old Jóvenes Emprendedores line no longer appears among ENISA's lines, so we leave it out.</>}</P>}
            <Working lines={[
              <>{t("Own funds today", "Fondos propios hoy")} {eur(own!)} ÷ {fx(L.ratio, 1)} = {eur(st.before.byFunds)}, {t("capped at", "con tope en")} {eur(L.max)} → <b>{eur(st.before.amount)}</b> {t("before the round", "antes de la ronda")}</>,
              ...(equity > 0 ? [<>{t("After the round", "Tras la ronda")}: ({eur(own!)} + {eur(equity)}) ÷ {fx(L.ratio, 1)} = {eur(st.after.byFunds)} → <b>{eur(st.after.amount)}</b></>] : []),
              ...(line === "jovenes" ? [<>{t("Own funds needed for the full", "Fondos propios necesarios para los")} {eur(L.max)}: {eur(L.max * L.ratio)}. {st.after.capped ? t("You're there.", "Ya llegas.") : `${t("Still missing", "Te faltan")}: ${eur(Math.max(0, L.max * L.ratio - own! - equity))}`}</>] : []),
              <>{t("Interest, first tranche", "Interés, primer tramo")}: Euribor {pct(EURIBOR_OCT_2026, 3)} + {pct(ENISA_TERMS.spread, 0)} = {pct(cost.rate, 2)} → {eur(cost.yearly)} {t("a year", "al año")} ({eur(st.after.amount * (EURIBOR_OCT_2026 + ENISA_TERMS.spreadWeak))} {t("on a weaker rating", "con peor rating")}), {t("plus a", "más")} {eur(cost.fee)} {t("opening fee", "de comisión de apertura")}</>,
            ]}>
              {es
                ? <p className="text-[13px] leading-relaxed text-muted-foreground">Euribor de octubre de 2026.<Ref id="euribor" /> El primer tramo es Euribor más 4 puntos, o 6 con peor rating; el segundo depende de tu rentabilidad.<Ref id="enisaRate" /> Hasta 7 años, los 2 primeros sin devolver principal.<Ref id="enisaTerms" /></p>
                : <p className="text-[13px] leading-relaxed text-muted-foreground">Euribor from October 2026.<Ref id="euribor" /> The first tranche is Euribor plus 4 points, or 6 on a weaker rating; the second depends on your profitability.<Ref id="enisaRate" /> Up to 7 years, the first 2 without repaying principal.<Ref id="enisaTerms" /></p>}
            </Working>
            <RuleSources ids={["enisaAmount", "enisaOwnFunds", "enisaTerms", "enisaSpread", "euribor", "enisaJovenes"]} />
          </div>

          <div className="grid gap-3">
            <b className="text-[18px] tracking-[-0.02em]">2 · {t("Neotec grant", "Ayuda Neotec")}</b>
            {es
              ? <P muted>Subvenciones del CDTI para empresas tecnológicas de menos de 3 años con al menos 20.000 € de capital social.<Ref id="neotec" /> Deben tener al menos 6 meses.<Ref id="neotecAge" /> La ayuda cubre hasta el 70 % del proyecto, con tope de 250.000 €, o el 85 % y 325.000 € si contratas a un doctor.<Ref id="neotecRate" /> Los presupuestos van de 175.000 € a 750.000 €, y hasta el 60 % puede llegar como anticipo, con tope de 150.000 €.<Ref id="neotecTerms" /></P>
              : <P muted>CDTI grants for technology companies under 3 years old with at least €20,000 of share capital.<Ref id="neotec" /> They must be at least 6 months old.<Ref id="neotecAge" /> The grant covers up to 70% of the project, capped at €250k, or 85% and €325k if you hire a PhD.<Ref id="neotecRate" /> Budgets run from €175k to €750k, and up to 60% can come as an advance, capped at €150k.<Ref id="neotecTerms" /></P>}
            {neo.eligible ? (
              <Working lines={[
                <>{eur(Math.min(budget, NEOTEC.maxBudget))} × {pct(phd ? NEOTEC.phdRate : NEOTEC.rate, 0)} = {eur(Math.min(budget, NEOTEC.maxBudget) * (phd ? NEOTEC.phdRate : NEOTEC.rate))}, {t("capped at", "con tope en")} {eur(phd ? NEOTEC.phdCap : NEOTEC.cap)} → <b>{eur(neo.grant)}</b></>,
                <>{t("You co-fund the other", "Tú cofinancias los otros")} {eur(neo.coFund)}. {t("Advance up to", "Anticipo de hasta")} {eur(neo.advance)}</>,
              ]} />
            ) : <Verdict tone="warn" title={t("Not eligible for Neotec yet", "Todavía no puedes optar a Neotec")}>{neo.why.join(" ")}</Verdict>}
            <p className="text-[13px] text-muted-foreground">{t("Neotec is competitive: it's a yearly call, and meeting the rules doesn't guarantee the grant. The 2026 call closed on 14 May 2026; these are its rules until the next one is out.", "Neotec es competitiva: es una convocatoria anual, y cumplir los requisitos no garantiza la ayuda. La convocatoria 2026 cerró el 14 de mayo de 2026; estas son sus reglas hasta que salga la siguiente.")}</p>
            <RuleSources ids={["neotecEligibility", "neotecBudget", "neotecGrant", "neotecAdvance", "neotecCall"]} />
          </div>

          <div className="grid gap-3">
            <b className="text-[18px] tracking-[-0.02em]">3 · {t("Your funding stack", "Tu financiación combinada")}</b>
            <Bars max={Math.max(1, st.total)} fmt={v => eur(v)} rows={[
              { label: t("Equity", "Capital"), v: equity, tone: "bg-navy/60" },
              { label: t("ENISA loan", "Préstamo ENISA"), v: st.after.amount, tone: "bg-brand-blue" },
              { label: t("Neotec grant", "Ayuda Neotec"), v: neo.grant, tone: "bg-ok" },
            ]} />
            <Working lines={[
              <>Total: {eur(equity)} + {eur(st.after.amount)} + {eur(neo.grant)} = <b>{eur(st.total)}</b></>,
              ...(pre > 0 && equity > 0 ? [
                <>{t("You sell", "Cedes")} {eur(equity)} ÷ ({eur(pre)} + {eur(equity)}) = <b>{pct(st.dilution)}</b></>,
                <>{t(`Raising all ${eur(st.total)} as equity would sell ${pct(st.allEquity)}. The stack saves you ${pct(st.saved)} of the company`, `Levantar los ${eur(st.total)} en capital te costaría el ${pct(st.allEquity)}. Combinarlo te ahorra el ${pct(st.saved)} de la empresa`)}</>,
              ] : []),
              ...(burn ? [<>{t(`At ${eur(burn)} a month, the total buys ${fx(st.total / burn, 1)} months`, `A ${eur(burn)} al mes, el total te da ${fx(st.total / burn, 1)} meses`)}</>] : []),
            ]} />
            {equity > 0 && st.after.amount > st.before.amount && <Verdict tone="ok" title={t("Raise equity first, then ENISA", "Primero la ronda, luego ENISA")}>{t(`Your round adds ${eur(st.after.amount - st.before.amount)} of ENISA capacity. Apply once the round has closed and your own funds show it.`, `Tu ronda añade ${eur(st.after.amount - st.before.amount)} de capacidad ENISA. Solicítalo cuando la ronda esté cerrada y se vea en tus fondos propios.`)}</Verdict>}
          </div>
          <FundingLead enisa={st.after.amount} neotec={neo.grant} inputs={{ ageMonths: age!, capital, ownFunds: own!, equity, pre, budget, young, tech, phd }} />
        </>
      )}
      {es
        ? <p className="text-[13px] text-muted-foreground">Un caso real de Neotec: Autopilot Tech SL recibió {eur(AUTOPILOT.grant)} sobre un presupuesto de {eur(AUTOPILOT.budget)} en 2025.<Ref id="autopilot" /> No es asesoramiento financiero ni legal: revisa la convocatoria vigente de cada programa antes de solicitar.</p>
        : <p className="text-[13px] text-muted-foreground">For a real Neotec grant: Autopilot Tech SL got {eur(AUTOPILOT.grant)} on a {eur(AUTOPILOT.budget)} budget in 2025.<Ref id="autopilot" /> Not financial or legal advice: check each programme's current call before applying.</p>}
    </div>
  )
}

/** The planner as a tool tab, with its own sources. */
const TOOL_SOURCES = L9_SOURCES.filter(s => s.id !== "enisaAvg" && s.id !== "leyStartups")

export function FundingStack() {
  const { t } = useLang()
  return (
    <SourcesProvider value={TOOL_SOURCES}>
      <section className="grid gap-6 rounded-[24px] bg-card p-5 sm:p-7 lift">
        <header className="grid gap-2">
          <h2 className="text-[26px] font-semibold tracking-[-0.025em]">{t("Public money first", "Primero, el dinero público")}</h2>
          <p className="max-w-[60ch] text-[16px] leading-relaxed text-muted-foreground">{t("How much of your next round can come from ENISA and Neotec instead of equity, worked out on your numbers.", "Cuánto de tu próxima ronda puede venir de ENISA y Neotec en lugar de capital, calculado con tus números.")}</p>
        </header>
        <FundingPlanner />
        <SourceList sources={TOOL_SOURCES} />
      </section>
    </SourcesProvider>
  )
}
