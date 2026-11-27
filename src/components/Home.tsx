// The front page after the hero, in the order a visitor needs it: proof, how it works, what it costs, one last ask.
// Short on purpose: each block is a headline and a line or two. Every figure here is a count from the app's own data.
import { useLang } from "@/lib/i18n"
import { openUpgrade } from "@/lib/paid"
import { PRICES, PRO_LIST } from "@/components/Upgrade"
import { SPAIN_META } from "@/lib/spain"
import { MODULES } from "@/lib/lessons"
import { PRESETS } from "@/lib/model"
import { money, pct } from "@/lib/format"
import { REAL_CASES } from "@/lib/real-cases"
import { LogoMark } from "@/components/Logo"
import { inClaude } from "@/lib/runtime"
import { Glyph } from "@/components/Glyphs"

type Go = (target: string) => void
/** "Start free" opens the tool on a sample company: no questions first. The 60-second setup stays one click away inside the tool. */
export const startFree = () => window.dispatchEvent(new CustomEvent("rm:start"))
const REAL_N = Object.keys(REAL_CASES).length
const big = "text-[clamp(32px,4vw,48px)] font-bold leading-none tracking-[-0.045em]"
const h2 = "text-[clamp(36px,4.6vw,60px)] font-bold leading-[1.02] tracking-[-0.045em]"
const kicker = "font-mono text-[12px] uppercase tracking-[0.14em] text-muted-foreground"

/** Four big numbers with tiny labels, right under the hero. */
export function ProofStrip() {
  const { t } = useLang()
  const items: [string, string][] = [
    [String(REAL_N), t("real startups to compare your numbers with", "startups reales con las que comparar tus números")],
    [SPAIN_META.companies.toLocaleString("en-GB"), t("Spanish companies' filed accounts in the benchmarks", "cuentas depositadas de empresas españolas en los benchmarks")],
    ["€1.5M", t("the largest ENISA loan you can plan next to your round, plus Neotec grants", "el mayor préstamo ENISA que puedes planificar junto a tu ronda, más Neotec")],
    [String(MODULES.length), t("free classes on startup finance", "clases gratis de finanzas para startups")],
  ]
  return (
    <section className="bg-night text-white" aria-label={t("In numbers", "En cifras")}><div className="gutter border-t border-white/10 py-12">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
        {items.map(([n, l]) => (
          <div key={l} className="grid content-start gap-2">
            <dt className={big}>{n}</dt>
            <dd className="max-w-[26ch] text-[14px] leading-snug text-white/60">{l}</dd>
          </div>
        ))}
      </dl>
    </div></section>
  )
}

/** How it works, in three steps. */
export function ThreeSteps() {
  const { t } = useLang()
  const steps: [string, string][] = [
    [t("Type four numbers.", "Escribe cuatro números."), t("Cash, monthly spend, revenue and the raise. Or drop in your deck or spreadsheet.", "Caja, gasto mensual, ingresos y la ronda. O sube tu deck o tu Excel.")],
    [t("See your runway and your round.", "Mira tu runway y tu ronda."), t("How long the money lasts, when to start raising, what you give away, and the smallest fix if it doesn't add up.", "Cuánto dura el dinero, cuándo empezar a levantar, qué cedes y el ajuste más pequeño si no cuadra.")],
    [t("Take it to investors.", "Llévalo a los inversores."), t("A one-page summary and an Excel file with live formulas. ", "Un resumen de una página y un Excel con fórmulas vivas.")],
  ]
  return (
    <section className="bg-night text-white" aria-labelledby="steps-title">
      <div className="gutter py-20 md:py-24">
        <div className={`${kicker} !text-white/60`}>{t("How it works", "Cómo funciona")}</div>
        <h2 id="steps-title" className={`mt-3 ${h2}`}>{t("Three steps.", "Tres pasos.")}</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map(([title, body], i) => (
            <li key={title} className="grid content-start gap-3 rounded-[24px] border border-white/15 p-6 sm:p-7">
              <span className="font-mono text-[13px] text-white/60">0{i + 1}</span>
              <b className="text-[22px] font-semibold leading-tight tracking-[-0.02em]">{title}</b>
              <span className="text-[15px] leading-relaxed text-white/70">{body}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={startFree} className="rm-cta mt-10 rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-navy">{t("Try it with your numbers", "Pruébalo con tus números")}</button>
      </div>
    </section>
  )
}

/** Free, Pro and cohort seats side by side. Prices come from the same constants as the checkout. */
export function Pricing() {
  const { t } = useLang()
  const free = [t("Your numbers and the base-case forecast", "Tus números y la previsión base"), t("Round and cap table", "Ronda y cap table"), t("ENISA + Neotec planner", "Planificador ENISA + Neotec"), t(`${REAL_N} real-company cases`, `${REAL_N} casos de empresas reales`), t("All 9 Learn classes and Bob, 10 questions a day", "Las 9 clases de Aprende y Bob, 10 preguntas al día")]
  return (
    <section id="pricing" className="gutter scroll-mt-24 py-20 md:py-24" aria-labelledby="pricing-title">
      <div className={kicker}>{t("Pricing", "Precios")}</div>
      <h2 id="pricing-title" className={`mt-3 ${h2}`}>{t("Start free. Pay when it's worth it.", "Empieza gratis. Paga cuando merezca la pena.")}</h2>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <div className="grid content-start gap-4 rounded-[24px] border border-line bg-card p-6 sm:p-7">
          <span className={kicker}>{t("Free", "Gratis")}</span>
          <b className={big}>€0</b>
          <ul className="m-0 grid list-none gap-2 p-0 text-[15px] text-muted-foreground">{free.map(x => <li key={x}>✓ {x}</li>)}</ul>
          <button type="button" onClick={startFree} className="rm-cta justify-self-start rounded-full bg-ink px-5 py-2.5 text-[15px] font-semibold text-ink-fg">{t("Start free", "Empieza gratis")}</button>
        </div>
        <div className="grid content-start gap-4 rounded-[24px] border-2 border-brand-blue bg-card p-6 sm:p-7">
          <span className={`${kicker} !text-brand-blue`}>Pro</span>
          <b className={big}>€{PRICES.month}<span className="text-[16px] font-medium tracking-normal text-muted-foreground"> {t("/month", "/mes")}</span></b>
          <span className="-mt-2 text-[13px] text-muted-foreground">{t(`or €${PRICES.year} a year`, `o ${PRICES.year} € al año`)}</span>
          <ul className="m-0 grid list-none gap-2 p-0 text-[15px]">{PRO_LIST.map(x => <li key={x}>✓ {x}</li>)}</ul>
          <button type="button" onClick={() => openUpgrade()} className="rm-cta justify-self-start rounded-full bg-brand-blue px-5 py-2.5 text-[15px] font-semibold text-white">{t("Get Pro", "Hazte Pro")}</button>
        </div>
        <div className="grid content-start gap-4 rounded-[24px] bg-navy p-6 text-white sm:p-7">
          <span className={`${kicker} !text-white/60`}>{t("For programmes", "Para programas")}</span>
          <b className={big}>€{PRICES.cohort}<span className="text-[16px] font-medium tracking-normal text-white/60"> {t("/cohort", "/cohorte")}</span></b>
          <ul className="m-0 grid list-none gap-2 p-0 text-[15px] text-white/80">
            <li>✓ {t("Pro for 20 founders, 6 months", "Pro para 20 founders, 6 meses")}</li>
            <li>✓ {t("One invoice, founders join with a code", "Una factura; los founders entran con un código")}</li>
            <li>✓ {t("Same one-pager format for the whole cohort", "El mismo one-pager para toda la cohorte")}</li>
          </ul>
          <a href="#accelerators" className="rm-cta justify-self-start rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold text-navy no-underline">{t("See the programme offer", "Ver la oferta para programas")}</a>
        </div>
      </div>
      <p className="mt-4 text-[13px] text-muted-foreground">{t("Prices include no VAT; it's added at checkout where it applies.", "Precios sin IVA; se añade al pagar cuando corresponde.")}</p>
    </section>
  )
}

/** The last ask, then a footer with every page, CoCo-style. */
export function FinalCta() {
  const { t } = useLang()
  return (
    <section className="gutter py-24 text-center md:py-28">
      <h2 className="mx-auto max-w-[16ch] text-[clamp(40px,6vw,80px)] font-semibold leading-[0.98] tracking-[-0.045em]">{t("See your runway in 60 seconds.", "Mira tu runway en 60 segundos.")}</h2>
      <button type="button" onClick={startFree} className="rm-cta mt-9 inline-flex rounded-full bg-brand-blue px-7 py-3.5 text-[16px] font-semibold text-white shadow-[0_10px_30px_-12px_hsl(229_87%_50%/.8)]">{t("Start free", "Empieza gratis")}</button>
      <p className="mt-4 text-[14px] text-muted-foreground">{t("No card. All nine classes are free.", "Sin tarjeta. Las nueve clases son gratis.")}</p>
    </section>
  )
}

export function SiteFooter({ go }: { go: Go }) {
  const { t } = useLang()
  const cols: [string, [string, string][]][] = [
    [t("Product", "Producto"), [[t("Cash forecast", "Previsión de caja"), "forecast"], [t("Round & cap table", "Ronda y cap table"), "round"], [t("Public money", "Dinero público"), "public"], [t("Investor one-pager", "One-pager para inversores"), "pitch"]]],
    [t("Learn", "Aprende"), [[t("Free classes", "Clases gratis"), "#learn"], [t("Real cases", "Casos reales"), "cases"], [t("Benchmarks", "Benchmarks"), "compare"], [t("Data desk", "Datos"), "#data-desk"]]],
    [t("Company", "Empresa"), [[t("For programmes", "Para programas"), "#accelerators"], [t("Pricing", "Precios"), "#pricing"], [t("Ask Bob", "Pregunta a Bob"), "bob"]]],
  ]
  const legal: [string, string][] = inClaude() ? [] : [[t("Privacy", "Privacidad"), "/privacy.html"], [t("Terms", "Términos"), "/terms.html"]]
  const link = "text-[15px] text-white/80 no-underline hover:text-white text-left"
  return (
    <footer className="bg-navy text-white">
      <div className="gutter grid gap-10 py-14 md:grid-cols-[1.2fr_repeat(4,1fr)]">
        <div className="grid content-start gap-4">
          <span className="flex items-center gap-2.5 text-[17px] font-semibold"><LogoMark size={26} />raise/maths</span>
          <button type="button" onClick={startFree} className="justify-self-start rounded-full border border-white/30 px-5 py-2.5 text-[14px] font-semibold">{t("Start free", "Empieza gratis")}</button>
        </div>
        {cols.map(([h, items]) => (
          <nav key={h} className="grid content-start gap-3" aria-label={h}>
            <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/50">{h}</span>
            {items.map(([l, to]) => to.startsWith("#")
              ? <a key={l} href={to} className={link}>{l}</a>
              : <button key={l} type="button" onClick={() => go(to)} className={link}>{l}</button>)}
          </nav>
        ))}
        {legal.length > 0 && <nav className="grid content-start gap-3" aria-label={t("Legal", "Legal")}>
          <span className="font-mono text-[12px] uppercase tracking-[0.14em] text-white/50">{t("Legal", "Legal")}</span>
          {legal.map(([l, href]) => <a key={l} href={href} className={link}>{l}</a>)}
        </nav>}
      </div>
      <div className="gutter flex flex-wrap justify-between gap-3 border-t border-white/10 py-6 text-[13px] text-white/60">
        <span>raise/maths</span>
        <span>{t("Not financial advice.", "No es asesoramiento financiero.")}</span>
      </div>
    </footer>
  )
}

/** What you get, as CoCo lists its products: a name, one line, an arrow. No paragraphs. */
export function WhatYouGet({ go }: { go: Go }) {
  const { t } = useLang()
  const cards: [string, string, string][] = [
    [t("Cash forecast", "Previsión de caja"), t("Know the month the money runs out.", "Sabe en qué mes se acaba el dinero."), "forecast"],
    [t("Round & cap table", "Ronda y cap table"), t("See what you give away before you sign.", "Mira lo que cedes antes de firmar."), "round"],
    [t("Public money", "Dinero público"), t("Add an ENISA loan or a Neotec grant to the round.", "Suma un préstamo ENISA o una ayuda Neotec a la ronda."), "public"],
    [t("Investor one-pager", "One-pager para inversores"), t("One page an investor reads in two minutes.", "Una página que un inversor lee en dos minutos."), "pitch"],
  ]
  return (
    <section id="offer" className="gutter scroll-mt-24 py-20 md:py-24" aria-labelledby="offer-title">
      <div className={kicker}>{t("What you get", "Qué incluye")}</div>
      <h2 id="offer-title" className={`mt-3 max-w-[18ch] ${h2}`}>{t("Four answers investors want first.", "Las cuatro respuestas que quieren los inversores.")}</h2>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {cards.map(([name, line, to]) => (
          <button key={to} type="button" onClick={() => go(to)} className="rm-tile group grid content-between gap-6 rounded-[24px] bg-night p-7 text-left text-white">
            <span className="rounded-[18px] bg-white/[.04] p-5 ring-1 ring-white/10"><Glyph kind={to as "forecast"} dark className="h-[88px] w-full" /></span>
            <span className="grid gap-2">
              <b className="text-[26px] font-bold tracking-[-0.03em]">{name}</b>
              <span className="text-[17px] text-white/70">{line}</span>
            </span>
            <span aria-hidden className="text-[22px] transition-transform group-hover:translate-x-1">→</span>
          </button>
        ))}
      </div>
    </section>
  )
}

// Real rounds with a published amount and pre-money (both quoted from the cited source), run through the same maths.
// The highlighted number is arithmetic on those two quotes: raise ÷ (pre-money + raise).
const EXAMPLES = ["bufferA", "impossibrew", "goodthoughts", "qwesty"].filter(k => PRESETS[k]?.src?.raise && PRESETS[k]?.src?.pre)

/** Real startups' rounds, CoCo customer-story style: a name, one big highlighted number, one line. */
export function Examples({ onLoad }: { onLoad: (k: string) => void }) {
  const { t } = useLang()
  const label: Record<string, string> = { night: t("Drinks", "Bebidas"), consumer: t("Consumer", "Consumo"), health: t("Health", "Salud"), fintech: "Fintech", saas: "SaaS", hardware: "Hardware" }
  return (
    <section className="band" aria-labelledby="ex-title">
      <div className="gutter py-20 md:py-24">
        <div className={kicker}>{t("Real rounds", "Rondas reales")}</div>
        <h2 id="ex-title" className={`mt-3 max-w-[20ch] ${h2}`}>{t("What real founders gave away.", "Lo que cedieron founders reales.")}</h2>
        <p className="mt-4 max-w-[52ch] text-[17px] text-muted-foreground">{t("Published rounds, run through the same maths you'll use. Open one to see its runway, cap table and one-pager.", "Rondas publicadas, con las mismas cuentas que usarás tú. Abre una para ver su runway, cap table y one-pager.")}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EXAMPLES.map(k => {
            const p = PRESETS[k], x = p.inputs, sym = p.ccy === "GBP" ? "£" : p.ccy === "USD" ? "$" : "€"
            const dil = x.raise / (x.pre + x.raise)
            return (
              <div key={k} className="grid content-start gap-4 rounded-[24px] border border-line bg-card p-6">
                <b className="text-[17px] font-semibold">{x.name}</b>
                <span className="justify-self-start bg-brand-mint px-2.5 py-1 text-[clamp(32px,3.4vw,42px)] font-bold leading-none tracking-[-0.04em] text-brand-mint-ink">{pct(dil, 1)}</span>
                <span className="text-[16px] font-medium leading-snug">{t(`given away for ${money(x.raise, sym)} at ${money(x.pre, sym)} pre-money`, `cedido por ${money(x.raise, sym)} con ${money(x.pre, sym)} pre-money`)}</span>
                <span className="text-[13px] text-muted-foreground">{label[p.group ?? ""] ?? ""} · {p.region.toUpperCase()} · {p.asOf?.slice(0, 4)}</span>
                <button type="button" onClick={() => onLoad(k)} className="justify-self-start border-b-2 border-foreground pb-0.5 text-[15px] font-semibold">{t("Open their plan", "Abrir su plan")}</button>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
