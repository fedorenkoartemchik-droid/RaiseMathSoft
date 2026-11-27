// Lesson 5: Does each customer make you money? CAC, LTV, LTV:CAC and months to recover CAC on the founder's own
// numbers, David Skok's two rules, and Blue Apron's S-1 as the real case.
import { useState } from "react"
import { unitEconomics } from "@/lib/lessons"
import { BLUE_APRON, L5_QUIZ } from "@/lib/lesson-content"
import { CaseCard, Field, Formula, Grid, P, Part, Quiz, Ref, Remember, Verdict, Waiting, Working, eur, num } from "./kit"

export function L5() {
  const [priceS, setPrice] = useState(""), [marginS, setMargin] = useState(""), [churnS, setChurn] = useState("")
  const [mktS, setMkt] = useState(""), [newS, setNew] = useState("")
  const price = num(priceS), margin = num(marginS), churn = num(churnS), mkt = num(mktS), nw = num(newS)
  const ready = price !== null && margin !== null && churn !== null && mkt !== null && nw !== null && nw > 0 && churn > 0
  const u = ready ? unitEconomics({ price: price!, margin: margin! / 100, churn: churn! / 100, marketing: mkt!, newCustomers: nw! }) : null
  const good = u ? u.ratio >= 3 && u.payback <= 12 : false

  return (
    <>
      <Part n={1} title="Your numbers">
        <Grid cols={3}>
          <Field label="Price per customer, a month" value={priceS} set={setPrice} />
          <Field label="Gross margin" unit="%" after value={marginS} set={setMargin} hint="What you keep after the direct cost of serving them." />
          <Field label="Customers who leave each month" unit="%" after value={churnS} set={setChurn} hint="Monthly churn." />
          <Field label="Sales and marketing, a month" value={mktS} set={setMkt} />
          <Field label="New customers, a month" unit="" value={newS} set={setNew} />
        </Grid>
      </Part>

      <Part n={2} title="The four numbers">
        <Formula eq="CAC = Sales and marketing spend ÷ New customers" parts={[["CAC", "What it costs you to win one customer"]]} />
        <Formula eq="LTV = Price × Gross margin ÷ Monthly churn" parts={[["LTV", "The gross profit a customer brings before they leave. 1 ÷ churn is how many months they stay"]]} />
        <Formula eq="Months to recover CAC = CAC ÷ (Price × Gross margin)" parts={[["Months to recover CAC", "How long before a customer has paid back what you spent to win them"]]} />
        <P muted>David Skok's two rules for a healthy subscription business: LTV at least 3 times CAC, and CAC earned back in under 12 months.<Ref id="skok" /><Ref id="skokDef" /></P>
        {!u ? <Waiting /> : (
          <>
            <Working lines={[
              <>CAC = {eur(mkt!)} ÷ {nw} = {eur(u.cac)}</>,
              <>Average customer stays 1 ÷ {churn}% = {u.lifetime.toFixed(1)} months</>,
              <>LTV = {eur(price!)} × {margin}% ÷ {churn}% = {eur(u.ltv)}</>,
              <>LTV : CAC = {eur(u.ltv)} ÷ {eur(u.cac)} = {u.ratio.toFixed(1)}×</>,
              <>Months to recover CAC = {eur(u.cac)} ÷ {eur(u.monthlyProfit)} = {u.payback.toFixed(1)} months</>,
            ]} />
            <Verdict tone={good ? "ok" : u.ratio >= 1 ? "warn" : "bad"} title={good ? "Healthy: you can spend more on growth" : u.ratio >= 1 ? "Works, but thin" : "Each customer loses you money"}>
              {good ? "Both rules pass. Growth spending should pay back." :
                `${u.ratio < 3 ? `LTV is ${u.ratio.toFixed(1)}× CAC, under 3×. ` : ""}${u.payback > 12 ? `It takes ${u.payback.toFixed(0)} months to earn CAC back, over 12. ` : ""}Raise price, cut churn or find cheaper channels before spending more.`}
            </Verdict>
          </>
        )}
      </Part>

      <Part n={3} title="A real company: Blue Apron">
        <CaseCard name="Blue Apron" src={["nextview", "fbn", "fool"]} sub="US meal kits · S-1 filed for its 2017 IPO" lines={[
          <>Average CAC, 2014 to 2016: ${BLUE_APRON.cac}</>,
          <>Net revenue per customer after 6 months (2016 customers): ${BLUE_APRON.rev6m2016}</>,
          <>${BLUE_APRON.rev6m2016} ÷ ${BLUE_APRON.cac} = {(BLUE_APRON.rev6m2016 / BLUE_APRON.cac).toFixed(1)}× in six months: looks great</>,
          <>But in the 12 months before the IPO: ${BLUE_APRON.recentCac} of marketing per new customer</>,
          <>${BLUE_APRON.rev6m2016} ÷ ${BLUE_APRON.recentCac} = {(BLUE_APRON.rev6m2016 / BLUE_APRON.recentCac).toFixed(2)}×, and that's revenue, before food and delivery costs</>,
        ]} note="The long-run average hid that new customers had become about five times more expensive. Always look at your most recent months, by channel." />
      </Part>

      <Part n={4} title="Check yourself"><Quiz quiz={L5_QUIZ} /></Part>

      <Part n={5} title="What to remember">
        <Remember items={[
          "CAC = spend ÷ new customers. LTV = price × margin ÷ churn.",
          "Aim for LTV at least 3× CAC, and CAC back within 12 months.",
          "Averages hide trends: check this month's CAC, not the all-time one.",
        ]} />
      </Part>
    </>
  )
}
