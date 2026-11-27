// The one-pager: a round summary a founder can send, set in the Vienna Ledger house style
// (warm paper, ink, Instrument Serif for names and figures, Manrope for text, one small moss accent).
// Same HTML is used for the in-page preview (scoped under .vl) and the downloaded file.
import { money, pct } from "./format"
import type { Model } from "./model"
import { commitments, monthLabel } from "./commitments"

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!))
/** Ledger number style: negatives in parentheses. */
const led = (v: number, sym: string) => v < 0 ? `(${money(-v, sym)})` : money(v, sym)

import { VL_CSS } from "./onepager-style"
export { VL_CSS }

export type OnePagerExtra = { headline: string; sources: { typed: number; sourced: number; est: number }; cites?: { label: string; url: string }[]; asOf?: string }

/** The one-pager body (no <html>), scoped under .vl. */
export function onePagerBody(m: Model, ex: OnePagerExtra) {
  const s = m.sym, b = m.base, f = m.funds
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  const kf = [
    [m.raise > 0 ? money(m.raise, s) : "None", "Raising now"],
    [m.pre > 0 ? money(m.pre, s) : "Open", "Pre-money valuation"],
    [m.alive ? "Alive" : String(m.runway), m.alive ? `Break-even month ${b.breakeven}` : "Months of runway, base case"],
    [pct(m.pr.founderPct, 0), "Founders keep after the round"],
  ]
  const funds = f.rows.filter(r => r.pct > 0 || r.amt > 0)
  const fundsTable = m.raise > 0 ? `
    <table><thead><tr><th>Where it goes</th><th>Share</th><th>${esc(m.ccy)}</th></tr></thead><tbody>
    ${funds.map(r => `<tr><td><i class="sw" style="background:${r.color}"></i>${esc(r.label)}</td><td>${r.pct}%</td><td>${money(r.amt, s)}</td></tr>`).join("")}
    <tr class="total"><td>Total raise</td><td>100%</td><td>${money(m.raise, s)}</td></tr></tbody></table>
    <div class="src">Source: my calculation in Raise Maths from the founder's inputs. ${f.mode === "plan" ? `Measured over ${f.months} months (${esc(f.why ?? "")}); spend lines are split by their share of total spend.${f.short ? ` The plan needs ${money(f.short, s)} more than the raise.` : ""}` : "Split set by the founder, not from a line-by-line plan."}</div>` : `<p>Not raising. The forecast runs on today's cash.</p>`
  const marks = [6, 12, 18, 24].filter(n => n <= b.rows.length)
  const cashTable = `
    <table><thead><tr><th>Month</th>${marks.map(n => `<th>${n}</th>`).join("")}</tr></thead><tbody>
    <tr><td>Monthly revenue</td>${marks.map(n => `<td>${money(b.rows[n - 1].mrr, s)}</td>`).join("")}</tr>
    <tr><td>Monthly costs</td>${marks.map(n => `<td>${money(b.rows[n - 1].costs, s)}</td>`).join("")}</tr>
    <tr class="total"><td>Cash in the bank</td>${marks.map(n => `<td class="${b.rows[n - 1].cash < 0 ? "neg" : ""}">${led(b.rows[n - 1].cash, s)}</td>`).join("")}</tr></tbody></table>
    <div class="src">Source: my calculation, base case. Bear case (growth halved, costs +10%): ${isFinite(m.sc.bear.cashOut) ? `cash lasts ${m.sc.bear.cashOut - 1} months` : "cash doesn't run out"}. Bull case (growth +30%): ${isFinite(m.sc.bull.cashOut) ? `${m.sc.bull.cashOut - 1} months` : "doesn't run out"}.</div>`
  const cm = commitments(m)
  const ms = m.target > 0 ? (isFinite(b.targetHit) ? `${money(m.target, s)} monthly revenue in month ${b.targetHit}${!m.alive && isFinite(m.raiseBy) ? (b.targetHit <= m.raiseBy ? `, before the raise starts in month ${m.raiseBy}` : `, after the raise must start in month ${m.raiseBy}`) : ""}` : `${money(m.target, s)} monthly revenue is not reached in the forecast`) : "No milestone set yet"
  const src = ex.sources
  return `<div class="vl">
  <header><div><div class="eyebrow">Round summary</div><h1>${esc(m.name)}</h1></div>
  <div class="meta">${today}<br>Amounts in ${esc(m.ccyName)}${ex.asOf ? `<br>Figures as of ${esc(ex.asOf)}` : ""}</div></header>
  <p class="stand">${esc(ex.headline)}</p>
  <div class="kf">${kf.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>
  <div class="cols"><div>
    <section><div class="eyebrow">Exhibit 1 · Use of funds</div><h2>${m.raise > 0 ? (f.mode === "plan" && f.months ? (f.short ? `${money(m.raise, s)} covers ${pct(m.raise / (f.need || 1), 0)} of what the plan needs` : `${money(m.raise, s)} carries the plan for ${f.months} months`) : `${money(m.raise, s)}, split by the founder`) : "No round"}</h2>${fundsTable}</section>
    <section><div class="eyebrow">Exhibit 2 · Cash path</div><h2>${m.alive ? `Revenue covers costs from month ${b.breakeven}` : `Cash runs out in month ${b.cashOut} unless the next round closes`}</h2>${cashTable}</section>
  </div><aside class="side">
    <section><div class="eyebrow">Milestone</div><p>${esc(ms)}.</p></section>
    ${cm.length ? `<section><div class="eyebrow">Commitments</div><ol>${cm.map(c => `<li><b>By ${monthLabel(c.month)}: ${esc(c.what)}</b><span>Otherwise: ${esc(c.orElse)}.</span></li>`).join("")}</ol></section>` : ""}
    <section><div class="eyebrow">Where the inputs come from</div><p>${src.typed} typed by the founder, ${src.sourced} from public filings or the founder's posts, ${src.est} estimates. Estimates are the first thing to replace.</p>
    ${ex.cites?.length ? `<p class="src">${ex.cites.map(c => `<a href="${esc(c.url)}">${esc(c.label)}</a>`).join(" · ")}</p>` : ""}</section>
  </aside></div>
  <footer><span>Prepared with Raise Maths. Every figure comes from the forecast, not from an AI.</span><span>Not financial advice.</span></footer>
</div>`
}

/** A standalone HTML file for download. */
export function onePagerFile(m: Model, ex: OnePagerExtra) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(m.name)} round summary</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&display=swap">
<style>html,body{margin:0;background:#f3efe7}${VL_CSS}</style></head><body>${onePagerBody(m, ex)}</body></html>`
}

/** Plain-text version for pasting into an email. */
export function onePagerText(m: Model, ex: OnePagerExtra) {
  const s = m.sym
  const lines = [`${m.name}: round summary`, ex.headline, "",
    `Raising: ${m.raise > 0 ? money(m.raise, s) : "none"}${m.pre > 0 ? ` at ${money(m.pre, s)} pre-money` : ""}. Founders keep ${pct(m.pr.founderPct, 0)}.`,
    m.alive ? `Runway: cash never runs out; break-even in month ${m.base.breakeven}.` : `Runway: ${m.runway} months in the base case.`,
    ...(m.raise > 0 ? ["Use of funds:", ...m.funds.rows.filter(r => r.pct > 0).map(r => `- ${r.label}: ${r.pct}% (${money(r.amt, s)})`)] : []),
    ...commitments(m).map(c => `By ${monthLabel(c.month)}: ${c.what}.`)]
  return lines.join("\n")
}
