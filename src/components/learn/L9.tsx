// Lesson 9: Should you take ENISA before equity? Spain's public money for young companies, the rule that makes equity
// unlock ENISA, a real Neotec grant worked line by line, and the planner on the founder's own numbers.
// English and Spanish side by side: each paragraph keeps its source references in both.
import { AUTOPILOT, ENISA_AVG_2025, L9_QUIZ } from "@/lib/lesson-content"
import { L9_QUIZ_ES } from "@/lib/lessons-es"
import { NEOTEC } from "@/lib/funding-stack"
import { useLang } from "@/lib/i18n"
import { FundingPlanner } from "../FundingStack"
import { CaseCard, Formula, P, Part, Quiz, Ref, Remember, eur } from "./kit"

export function L9() {
  const { es, t } = useLang()
  const capped = Math.min(AUTOPILOT.budget * NEOTEC.phdRate, NEOTEC.phdCap)
  return (
    <>
      <Part n={1} title={t("Money you don't pay for with shares", "Dinero que no pagas con acciones")}>
        {es
          ? <P>En España hay dos fuentes públicas que pueden financiar una empresa joven sin quedarse con acciones. ENISA presta mediante préstamos participativos. Desde 2026 su línea principal, Startups y Pymes, va de 25.000 € a 1,5 M€.<Ref id="enisaLines" /> Su préstamo medio en 2025 fue de {eur(ENISA_AVG_2025)}.<Ref id="enisaAvg" /> Neotec, del CDTI, da subvenciones a empresas tecnológicas de menos de 3 años.<Ref id="neotec" /></P>
          : <P>In Spain, two public sources can fund a young company without taking any shares. ENISA lends as a participative loan. Since 2026 its main line, Startups y Pymes, goes from €25k to €1.5M.<Ref id="enisaLines" /> Its average loan in 2025 was {eur(ENISA_AVG_2025)}.<Ref id="enisaAvg" /> CDTI's Neotec gives grants to technology companies under 3 years old.<Ref id="neotec" /></P>}
        {es
          ? <P muted>Si ENISA te certifica como startup según la Ley de Startups, las stock options de tu equipo además tributan exentas hasta 50.000 € al año, frente a 12.000 € antes.<Ref id="leyStartups" /></P>
          : <P muted>If ENISA certifies you as a startup under the Startups Law, staff stock options are also tax-free up to €50,000 a year, up from €12,000.<Ref id="leyStartups" /></P>}
      </Part>

      <Part n={2} title={t("The rule that changes the order", "La regla que cambia el orden")}>
        <Formula eq={t("ENISA loan ≤ Own funds ÷ Ratio", "Préstamo ENISA ≤ Fondos propios ÷ Proporción")} parts={es ? [
          ["Fondos propios", "Capital social y reservas, menos las pérdidas acumuladas. El capital nuevo de una ronda los aumenta"],
          ["Proporción", "1 en Startups y Pymes: fondos propios al menos iguales al préstamo"],
        ] : [
          ["Own funds", "Fondos propios: share capital and reserves, minus losses so far. New equity adds to them"],
          ["Ratio", "1 on Startups y Pymes: own funds at least equal to the loan"],
        ]} />
        {es
          ? <P>Así que el capital va primero. Una ronda de 150.000 € no solo trae 150.000 €: en Startups y Pymes también permite que ENISA te preste hasta 150.000 € más. Levanta, cierra la ronda y luego solicita.<Ref id="enisaLines" /> Y por debajo de 25.000 € de fondos propios no hay préstamo: es el mínimo de la línea.</P>
          : <P>So equity comes first. A €150k round doesn't only bring €150k: on Startups y Pymes it also lets ENISA lend up to €150k more. Raise, close, then apply.<Ref id="enisaLines" /> And below €25k of own funds there's no loan: that's the line's minimum.</P>}
        <Formula eq={t("Interest = Euribor + 4 points (6 on a weaker rating) + a profit-linked tranche", "Interés = Euribor + 4 puntos (6 con peor rating) + un tramo ligado a beneficios")} parts={es ? [
          ["Primer tramo", "Se paga desde el principio, ganes dinero o no. Con el Euribor a un año en el 3,239 % en octubre de 2026, sale un 7,239 %"],
          ["Segundo tramo", "Depende de tu rentabilidad, con un máximo del 4,5–6,5 %. Es lo que gana ENISA si te va bien"],
        ] : [
          ["First tranche", "Paid from the start, profitable or not. With 1-year Euribor at 3.239% in October 2026, that's 7.239%"],
          ["Second tranche", "Depends on your profitability, capped at 4.5–6.5%. ENISA's upside when you do well"],
        ]} />
        {es
          ? <P muted>Fuentes: los dos tramos<Ref id="enisaRate" />, el Euribor<Ref id="euribor" /> y el plazo de hasta 7 años, con hasta 2 de carencia de principal.<Ref id="enisaTerms" /></P>
          : <P muted>Sources: both tranches<Ref id="enisaRate" />, Euribor<Ref id="euribor" />, and up to 7 years with up to 2 before repaying principal.<Ref id="enisaTerms" /></P>}
      </Part>

      <Part n={3} title={t("A real grant: Autopilot Tech", "Una ayuda real: Autopilot Tech")}>
        <CaseCard name="Autopilot Tech SL" src="autopilot" sub={t("AI sales automation · Neotec 2025", "Automatización de ventas con IA · Neotec 2025")} lines={es ? [
          <>Presupuesto del proyecto: {eur(AUTOPILOT.budget)}, con un doctor contratado, así que 85 % hasta {eur(NEOTEC.phdCap)}</>,
          <>85 % × {eur(AUTOPILOT.budget)} = {eur(AUTOPILOT.budget * NEOTEC.phdRate)} → tope en {eur(capped)}</>,
          <>+ {eur(AUTOPILOT.training)} de formación financiada = <b>{eur(capped + AUTOPILOT.training)}</b>, la ayuda publicada</>,
        ] : [
          <>Project budget: {eur(AUTOPILOT.budget)}, with a PhD hire, so 85% up to {eur(NEOTEC.phdCap)}</>,
          <>85% × {eur(AUTOPILOT.budget)} = {eur(AUTOPILOT.budget * NEOTEC.phdRate)} → capped at {eur(capped)}</>,
          <>+ {eur(AUTOPILOT.training)} of funded training = <b>{eur(capped + AUTOPILOT.training)}</b>, the published grant</>,
        ]} note={t("Under 3 years old, a real R&D project, and a grant worth far more than most pre-seed rounds, without selling a share.",
          "Menos de 3 años, un proyecto real de I+D y una ayuda que vale mucho más que la mayoría de rondas pre-seed, sin vender ni una acción.")} />
        {es
          ? <P muted>Los porcentajes y topes que hay detrás: 70 % hasta 250.000 €, u 85 % hasta 325.000 € con un doctor,<Ref id="neotecRate" /> sobre presupuestos de 175.000 € a 750.000 €, con formación financiada hasta 10.000 €.<Ref id="neotecTerms" /> La empresa debe tener al menos 6 meses.<Ref id="neotecAge" /></P>
          : <P muted>The rates and caps behind it: 70% up to €250k, or 85% up to €325k with a PhD,<Ref id="neotecRate" /> on budgets of €175k to €750k, with training funded up to €10k.<Ref id="neotecTerms" /> The company must be at least 6 months old.<Ref id="neotecAge" /></P>}
      </Part>

      <Part n={4} title={t("Your plan", "Tu plan")}><FundingPlanner /></Part>

      <Part n={5} title={t("Check yourself", "Ponte a prueba")}><Quiz quiz={es ? L9_QUIZ_ES : L9_QUIZ} /></Part>

      <Part n={6} title={t("What to remember", "Lo que debes recordar")}>
        <Remember items={es ? [
          "ENISA presta hasta tus fondos propios: primero levanta capital, luego solicita.",
          "Neotec puede cubrir del 70 al 85 % de un proyecto de I+D si tienes menos de 3 años y 20.000 € de capital.",
          "Súmalos: capital + el ENISA que desbloquea + Neotec. Cada euro público es un euro por el que no vendes acciones.",
        ] : [
          "ENISA lends up to your own funds: raise equity first, then apply.",
          "Neotec can cover 70–85% of an R&D project if you're under 3 years old with €20k of capital.",
          "Stack them: equity + the ENISA it unlocks + Neotec. Each public euro is a euro you don't sell shares for.",
        ]} />
      </Part>
    </>
  )
}
