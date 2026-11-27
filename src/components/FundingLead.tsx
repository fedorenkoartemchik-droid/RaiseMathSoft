// "Want a specialist to check your application?" Shown under the Public money planner once it finds a loan or grant.
// The founder leaves a name, email and company, ticks a consent box, and we email them. Nothing goes to any firm
// until they agree to that firm by email. The page says plainly that a firm may pay us if they're approved.
// Off unless the site is built with VITE_FUNDING_LEADS=on (docs/LEADS.md); in the single-file demo it shows but sends nothing.
import { useState } from "react"
import { postFundingLead } from "@/lib/api"
import { LEAD_CONSENT, LEAD_CONSENT_VERSION } from "@/lib/lead-consent"
import { useLang } from "@/lib/i18n"
import { eur } from "./learn/kit"

export const LEADS_ON = __DEMO__ || import.meta.env.VITE_FUNDING_LEADS === "on"

export type LeadInputs = { ageMonths: number; capital: number; ownFunds: number; equity: number; pre: number; budget: number; young: boolean; tech: boolean; phd: boolean }

// The server's messages are in English; these are the ones a founder can run into, in Spanish.
const ERR_ES: Record<number, string> = {
  400: "Revisa el formulario: falta algún dato o no es válido.",
  413: "El texto es demasiado largo.",
  422: "Con estos números todavía no hay préstamo ENISA ni ayuda Neotec que solicitar.",
  429: "Ya tenemos tu solicitud. Vuelve a intentarlo más tarde.",
}

export function FundingLead({ inputs, enisa, neotec }: { inputs: LeadInputs; enisa: number; neotec: number }) {
  const { lang, es, t } = useLang()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [company, setCompany] = useState(""), [website, setWebsite] = useState("")
  const [consent, setConsent] = useState(false)
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState("")
  if (!LEADS_ON || (enisa <= 0 && neotec <= 0)) return null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!consent) { setError(t("Tick the box to agree before sending.", "Marca la casilla para aceptar antes de enviar.")); return }
    setError(""); setState("sending")
    if (__DEMO__) { setState("done"); return }
    try {
      const r = await postFundingLead({ name, email, company, website, lang, consent: true, consentVersion: LEAD_CONSENT_VERSION, inputs })
      if (r.ok) { setState("done"); return }
      const body = await r.json().catch(() => ({})) as { error?: string }
      setError(es ? ERR_ES[r.status] ?? "No se ha podido enviar. Inténtalo de nuevo en un momento." : body.error ?? "Couldn't send it. Try again in a moment.")
    } catch { setError(t("Couldn't send it. Check your connection and try again.", "No se ha podido enviar. Revisa tu conexión e inténtalo de nuevo.")) }
    setState("idle")
  }

  const field = "w-full min-w-0 rounded-xl border border-line bg-card px-3 py-2.5 text-[16px] outline-none focus:border-brand-blue"
  const what = [enisa > 0 && `ENISA ${eur(enisa)}`, neotec > 0 && `Neotec ${eur(neotec)}`].filter(Boolean).join(" + ")

  if (state === "done") return (
    <div className="grid gap-1 rounded-[20px] bg-ok-soft p-5" role="status">
      <b className="text-[17px] text-ok">{t("Got it. We'll email you.", "Recibido. Te escribiremos.")}</b>
      <p className="text-[15px] leading-relaxed">{__DEMO__
        ? t("This is the demo, so nothing was sent or stored.", "Esto es la demo, así que no se ha enviado ni guardado nada.")
        : t("We'll write to you within a few working days with the name of a firm that fits. Nothing is passed on until you say yes.", "Te escribiremos en unos días laborables con el nombre de una consultora que encaje. No se pasa nada hasta que digas que sí.")}</p>
    </div>
  )

  return (
    <section className="grid gap-4 rounded-[20px] border border-line bg-card p-5 sm:p-6" aria-labelledby="lead-title">
      <div className="grid gap-1.5">
        <b id="lead-title" className="text-[18px] tracking-[-0.02em]">{t("Want a specialist to check your application?", "¿Quieres que un especialista revise tu solicitud?")}</b>
        <p className="max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">{t(
          `Some firms prepare ENISA and Neotec applications for a living. We can introduce you to one for ${what}.`,
          `Hay consultoras que se dedican a preparar solicitudes ENISA y Neotec. Podemos presentarte a una para ${what}.`)}</p>
      </div>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="rm-cta justify-self-start rounded-full bg-brand-blue px-5 py-2.5 text-[15px] font-semibold text-white">{t("Ask for an introduction", "Pedir una presentación")}</button>
      ) : (
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1.5"><span className="text-[14px] font-semibold">{t("Your name", "Tu nombre")}</span>
              <input className={field} value={name} onChange={e => setName(e.target.value)} autoComplete="name" maxLength={80} required /></label>
            <label className="grid gap-1.5"><span className="text-[14px] font-semibold">Email</span>
              <input className={field} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" maxLength={160} required /></label>
            <label className="grid gap-1.5"><span className="text-[14px] font-semibold">{t("Company", "Empresa")}</span>
              <input className={field} value={company} onChange={e => setCompany(e.target.value)} autoComplete="organization" maxLength={120} required /></label>
          </div>
          {/* people never see this field; scripts that fill every field give themselves away */}
          <input type="text" name="website" value={website} onChange={e => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          <ul className="grid max-w-[62ch] gap-1.5 text-[14px] leading-relaxed text-muted-foreground">
            <li>• {t("We send ourselves your contact details and the numbers you typed into the planner. Nothing else.", "Nos llegan tus datos de contacto y los números que has puesto en el planificador. Nada más.")}</li>
            <li>• {t("If you're approved through a firm we introduce, that firm may pay Raise Maths a fee. You pay us nothing, and the planner shows the same result either way.", "Si te aprueban a través de una consultora que te presentemos, esa consultora puede pagar una comisión a Raise Maths. Tú no nos pagas nada, y el planificador muestra el mismo resultado en cualquier caso.")}</li>
            <li>• {t("Nobody can promise approval: ENISA and CDTI decide.", "Nadie puede prometer la aprobación: deciden ENISA y el CDTI.")}</li>
          </ul>
          <label className="flex max-w-[62ch] items-start gap-3 text-[14px] leading-relaxed">
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[hsl(var(--brand-blue))]" />
            <span>{LEAD_CONSENT[lang]} <a href="/privacy.html" target="_blank" rel="noreferrer" className="text-brand-blue">{t("Privacy policy", "Política de privacidad")}</a></span>
          </label>
          {error && <p role="alert" className="text-[14px] text-bad">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={state === "sending" || name.trim().length < 2 || !email.includes("@") || company.trim().length < 2}
              className="rm-cta rounded-full bg-brand-blue px-5 py-2.5 text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">{state === "sending" ? t("Sending…", "Enviando…") : t("Send", "Enviar")}</button>
            <button type="button" onClick={() => setOpen(false)} className="rm-item rounded-full border border-line bg-card px-4 py-2.5 text-[15px] font-medium">{t("Cancel", "Cancelar")}</button>
          </div>
        </form>
      )}
    </section>
  )
}
