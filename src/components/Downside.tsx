import { useMemo, useState } from "react"
import { money, pct, int } from "@/lib/format"
import type { Model } from "@/lib/model"
import { listing, nextRound, type Protection } from "@/lib/downside"
import { useLang } from "@/lib/i18n"

const FOUNDERS = 10_000_000 // same starting shares as the cap table

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)}
      className="flex items-center gap-2.5 text-left text-[15px] font-semibold">
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? "bg-brand-blue" : "bg-line"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  )
}

function Range({ id, label, value, set, min, max }: { id: string; label: string; value: number; set: (v: number) => void; min: number; max: number }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="flex justify-between text-[13px] text-muted-foreground"><span>{label}</span><b className="text-foreground">−{value}%</b></label>
      <input id={id} type="range" min={min} max={max} step={5} value={value} onChange={e => set(Number(e.target.value))} className="w-full accent-[hsl(var(--brand-blue))]" />
    </div>
  )
}

function Stat({ k, v, sub, tone }: { k: string; v: string; sub?: string; tone?: "bad" }) {
  return (
    <div className="rounded-2xl bg-soft px-4 py-3">
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className={`mt-0.5 text-lg font-bold ${tone === "bad" ? "text-bad" : ""}`}>{v}</dd>
      {sub && <dd className="text-xs text-muted-foreground">{sub}</dd>}
    </div>
  )
}

/** Down-round and below-IPO scenarios on top of the round in the cap table. */
export function Downside({ m }: { m: Model }) {
  const { t } = useLang()
  const [down, setDown] = useState(false)
  const [drop, setDrop] = useState(30)
  const [prot, setProt] = useState<Protection>("weighted")
  const [ipo, setIpo] = useState(false)
  const [disc, setDisc] = useState(20)
  const [ipoRatchet, setIpoRatchet] = useState(false)

  const after = useMemo(() => ({ founders: FOUNDERS, total: m.pr.total, investorShares: m.pr.newShares, price: m.pr.price }), [m])
  const flat = useMemo(() => nextRound(after, m.raise, 0, prot), [after, m.raise, prot])
  const dr = useMemo(() => nextRound(after, m.raise, drop / 100, prot), [after, m.raise, drop, prot])
  const ls = useMemo(() => listing(after, disc / 100, ipoRatchet), [after, disc, ipoRatchet])

  if (m.raise <= 0 || !(m.pr.price > 0)) return null
  const s = m.sym
  const prots: [Protection, string][] = [["none", t("None", "Ninguna")], ["weighted", t("Weighted average", "Media ponderada")], ["ratchet", t("Full ratchet", "Full ratchet")]]

  return (
    <div className="grid min-w-0 gap-4 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div>
        <div className="text-[13px] font-medium text-muted-foreground">{t("Stress test", "Prueba de estrés")}</div>
        <div className="mt-0.5 text-[clamp(19px,2.2vw,23px)] font-semibold leading-tight tracking-[-0.025em]">{t("What if the price goes down?", "¿Y si el precio baja?")}</div>
        <p className="mt-1 text-[13px] text-muted-foreground">{t(
          "Your last round's price is not a promise. Private and public prices can move far apart, and the term sheet decides who pays for a lower one.",
          "El precio de tu última ronda no es una promesa. Los precios privados y públicos pueden separarse mucho, y el term sheet decide quién paga si bajan.")}</p>
      </div>

      {/* Down round */}
      <div className="grid gap-3 rounded-2xl border border-line p-4">
        <Toggle on={down} set={setDown} label={t("Next round is a down round", "La próxima ronda es a la baja")} />
        {down && <>
          <p className="text-[13px] text-muted-foreground">{t(
            `Your next round raises ${money(m.raise, s)} again, on a pre-money below this round's ${money(m.post, s)} post-money.`,
            `Tu próxima ronda levanta otra vez ${money(m.raise, s)}, con un pre-money por debajo del post-money de esta ronda (${money(m.post, s)}).`)}</p>
          <Range id="dr-drop" label={t("Next pre-money vs this post-money", "Próximo pre-money frente a este post-money")} value={drop} set={setDrop} min={5} max={80} />
          <div className="grid gap-1.5">
            <span className="text-[13px] text-muted-foreground">{t("Protection this round's investors have", "Protección de los inversores de esta ronda")}</span>
            <div className="inline-flex flex-wrap rounded-full bg-soft p-1" role="group" aria-label={t("Anti-dilution", "Antidilución")}>
              {prots.map(([k, l]) => (
                <button key={k} type="button" aria-pressed={prot === k} onClick={() => setProt(k)}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${prot === k ? "bg-ink text-ink-fg" : "text-muted-foreground"}`}>{l}</button>
              ))}
            </div>
          </div>
          {dr.ok ? <>
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-3">
              <Stat k={t("You keep after a flat round", "Te quedas tras una ronda plana")} v={pct(flat.founderPct)} sub={t(`worth ${money(flat.founderValue, s)}`, `vale ${money(flat.founderValue, s)}`)} />
              <Stat k={t("You keep after the down round", "Te quedas tras la ronda a la baja")} v={pct(dr.founderPct)} sub={t(`worth ${money(dr.founderValue, s)}`, `vale ${money(dr.founderValue, s)}`)} tone="bad" />
              <Stat k={t("Free shares to this round's investors", "Acciones gratis para los inversores de esta ronda")} v={int(dr.extra)} sub={dr.extra > 0 ? t(`at ${s}${dr.price.toFixed(4)} a share`, `a ${s}${dr.price.toFixed(4)} por acción`) : t("no anti-dilution", "sin antidilución")} />
            </dl>
            <p className="text-[13px] text-muted-foreground">{t(
              `The down round costs you ${pct(flat.founderPct - dr.founderPct)} of the company and ${money(flat.founderValue - dr.founderValue, s)} of paper value.`,
              `La ronda a la baja te cuesta ${pct(flat.founderPct - dr.founderPct)} de la empresa y ${money(flat.founderValue - dr.founderValue, s)} de valor sobre el papel.`)}
              {prot === "weighted" && t(" Broad-based weighted average is the usual term: the investors get some extra shares, scaled by how much new money comes in cheap.", " La media ponderada amplia es lo habitual: los inversores reciben algunas acciones extra, según cuánto dinero nuevo entra barato.")}
              {prot === "ratchet" && t(" A full ratchet reprices their whole investment to the new price, however little new money comes in. Push back on it.", " Un full ratchet ajusta toda su inversión al nuevo precio, entre poco o mucho dinero nuevo. Negócialo.")}
            </p>
          </> : <p className="rounded-2xl bg-soft px-4 py-3 text-[13px] font-semibold text-bad">{t(
            "At this price a full ratchet would hand this round's investors more than the whole company is worth. Nobody would price that round: it would be a recapitalisation.",
            "A este precio un full ratchet daría a los inversores de esta ronda más de lo que vale toda la empresa. Nadie cerraría esa ronda: sería una recapitalización.")}</p>}
        </>}
      </div>

      {/* Below IPO */}
      <div className="grid gap-3 rounded-2xl border border-line p-4">
        <Toggle on={ipo} set={setIpo} label={t("You list below the last private price", "Sales a bolsa por debajo del último precio privado")} />
        {ipo && <>
          <Range id="ipo-disc" label={t("Listing price vs this round's price", "Precio de salida frente al de esta ronda")} value={disc} set={setDisc} min={5} max={80} />
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={ipoRatchet} onChange={e => setIpoRatchet(e.target.checked)} className="size-4 accent-[hsl(var(--brand-blue))]" />
            {t("This round's investors have an IPO ratchet", "Los inversores de esta ronda tienen un IPO ratchet")}
          </label>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(150px,100%),1fr))] gap-3">
            <Stat k={t("Your stake at the private price", "Tu parte al precio privado")} v={money(ls.valuePrivate, s)} sub={`${s}${m.pr.price.toFixed(4)} ${t("a share", "por acción")}`} />
            <Stat k={t("Your stake at the listing price", "Tu parte al precio de salida")} v={money(ls.valuePublic, s)} sub={`${s}${ls.price.toFixed(4)} ${t("a share", "por acción")}`} tone="bad" />
            <Stat k={t("You own", "Tienes")} v={pct(ls.founderPct)} sub={ipoRatchet ? t(`after ${int(ls.extra)} ratchet shares`, `tras ${int(ls.extra)} acciones del ratchet`) : t("unchanged", "sin cambios")} />
          </dl>
          <p className="text-[13px] text-muted-foreground">{t(
            `Listing ${disc}% below the private price wipes ${money(ls.gap, s)} off your paper value.`,
            `Salir un ${disc}% por debajo del precio privado te quita ${money(ls.gap, s)} de valor sobre el papel.`)}
            {ipoRatchet && t(" With an IPO ratchet the investors are topped up with new shares so they get their money's worth, and you own less as well.", " Con un IPO ratchet los inversores reciben acciones nuevas para recuperar lo que pagaron, y además tú tienes menos.")}
            {t(" New shares sold in the listing itself are left out, so this shows the price effect alone.", " No incluye las acciones nuevas que se venden en la salida, así que muestra solo el efecto del precio.")}
          </p>
        </>}
      </div>

      {(down || ipo) && <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer font-semibold">{t("How this is worked out", "Cómo se calcula")}</summary>
        <div className="mt-2 grid gap-1 font-mono">
          <div>{t("this round", "esta ronda")}: {int(after.total)} {t("shares", "acciones")} × {s}{after.price.toFixed(4)} = {money(m.post, s)} post-money</div>
          {down && dr.ok && <>
            <div>{t("next pre-money", "próximo pre-money")} = {money(m.post, s)} × (1 − {drop}%) = {money(dr.preMoney, s)}</div>
            {prot === "weighted" && <div>CP2 = CP1 × (A + B) / (A + C), A = {int(after.total)}, B = {money(m.raise, s)} / CP1, C = {int(dr.newShares)}</div>}
            {prot === "ratchet" && <div>CP2 = {t("next round price", "precio de la próxima ronda")}</div>}
            <div>{t("price", "precio")} = {money(dr.preMoney, s)} / ({int(after.total)} + {int(dr.extra)}) = {s}{dr.price.toFixed(4)}</div>
            <div>{t("founders", "fundadores")} {int(FOUNDERS)} / {int(dr.total)} = {pct(dr.founderPct)}</div>
          </>}
          {ipo && <div>{t("listing", "salida")} = {s}{after.price.toFixed(4)} × (1 − {disc}%) = {s}{ls.price.toFixed(4)}; {int(FOUNDERS)} × {s}{ls.price.toFixed(4)} = {money(ls.valuePublic, s)}</div>}
          <div className="font-sans">{t("Anti-dilution formulas: ", "Fórmulas de antidilución: ")}<a className="underline" href="https://nvca.org/model-legal-documents/" target="_blank" rel="noopener">{t("NVCA model Certificate of Incorporation", "Certificate of Incorporation modelo de NVCA")}</a></div>
        </div>
      </details>}
    </div>
  )
}
