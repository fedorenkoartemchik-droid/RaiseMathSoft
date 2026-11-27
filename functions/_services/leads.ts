// Service: stores a founder's request for an introduction to an ENISA / Neotec firm (table funding_leads, D1).
// The loan and grant are worked out here from the inputs with the same maths the planner uses, so a stored request
// never carries numbers the page made up. Rows live 12 months, then are deleted on the next insert.
import type { LeadRequest } from "../_lib/lead-request"
import { LEAD_CONSENT_VERSION } from "../../src/lib/lead-consent"
import { bestLine, fundingStack, neotecGrant } from "../../src/lib/funding-stack"

export const LEAD_KEEP_SECONDS = 365 * 86400

/** What the planner would show for these inputs. */
export function leadNumbers(i: LeadRequest["inputs"]) {
  const line = bestLine({ young: i.young, ageMonths: i.ageMonths, ownFunds: i.ownFunds + i.equity })
  const neo = neotecGrant({ ageMonths: i.ageMonths, capital: i.capital, tech: i.tech, budget: i.budget, phd: i.phd })
  const st = fundingStack({ equity: i.equity, pre: i.pre, ownFunds: i.ownFunds, line, neotec: neo.grant })
  return { line, enisa: Math.round(st.after.amount), neotec: Math.round(neo.grant) }
}

export async function saveLead(db: D1Database, lead: LeadRequest, n: ReturnType<typeof leadNumbers>, now = Date.now()): Promise<string> {
  const t = Math.floor(now / 1000), id = crypto.randomUUID()
  await db.batch([
    db.prepare("DELETE FROM funding_leads WHERE expires_at <= ?1").bind(t),
    db.prepare("INSERT INTO funding_leads (id, created_at, expires_at, name, email, company, lang, inputs, line, enisa, neotec, consent_at, consent_version) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?2, ?12)")
      .bind(id, t, t + LEAD_KEEP_SECONDS, lead.name, lead.email, lead.company, lead.lang, JSON.stringify(lead.inputs), n.line, n.enisa, n.neotec, LEAD_CONSENT_VERSION),
  ])
  return id
}
