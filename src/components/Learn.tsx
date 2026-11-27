// The Learn tab: nine free classes, each answering one founder question on the founder's own numbers and checking it
// against real companies. #learn is the class list with a sign-up; #learn-1 … #learn-9 open a class. Class 1 opens for
// anyone; the others need a free account (an emailed sign-in link). Without sign-in configured (the demo) all open.
import { useEffect, useState } from "react"
import { LESSON_SOURCES, MODULES, hashFor, lessonOf, type LessonSource } from "@/lib/lessons"
import { L2_SOURCES, L3_SOURCES, L4_SOURCES, L5_SOURCES, L6_SOURCES, L7_SOURCES, L8_SOURCES, L9_SOURCES } from "@/lib/lesson-content"
import { useAuth, openSignIn } from "@/lib/auth"
import { useLang } from "@/lib/i18n"
import { MODULES_ES, SUB_ES } from "@/lib/lessons-es"
import { Glyph, LESSON_GLYPH } from "@/components/Glyphs"
import { PageHero, heroCta, heroGhost } from "@/components/PageHero"
import { BobMark } from "@/components/BobMark"
import { SourceList, SourcesProvider } from "./learn/kit"
import { L1, type LessonSeed } from "./learn/L1"
import { L2 } from "./learn/L2"
import { L3 } from "./learn/L3"
import { L4 } from "./learn/L4"
import { L5 } from "./learn/L5"
import { L6 } from "./learn/L6"
import { L7 } from "./learn/L7"
import { L8 } from "./learn/L8"
import { L9 } from "./learn/L9"

export type { LessonSeed }

const SUB: Record<number, string> = {
  1: "Answer four questions about your company. By the end you'll know your stage, how long your money lasts, when to start raising, how much to ask for, and what it will cost you.",
  2: "Hiring is the biggest lever on your runway. See month by month what each hire costs, and whether revenue catches spend before the money runs out.",
  3: "There's no formula for an early valuation, but there is a method: start from the market, work back from what you'll sell, and know how SAFEs count.",
  4: "Every round, and every option pool, takes a slice. Build your cap table across three rounds and see what you'll own at the end.",
  5: "What a customer costs you to win, what they're worth before they leave, and how long until they've paid you back.",
  6: "Turn two revenue numbers into a growth rate, compare it with the benchmarks investors use, and see how far you are from the next milestone.",
  7: "Split the round into what it buys each month, and check you reach your milestone with enough time left to raise again.",
  8: "Plan the bad case while things are fine: three scenarios, and the cut you'd make to keep twelve months of runway.",
  9: "Spain has public money for young companies that costs you no shares. See how much ENISA and Neotec could add to your round, and why equity has to come first.",
}
const SOURCES: Record<number, LessonSource[]> = { 1: LESSON_SOURCES, 2: L2_SOURCES, 3: L3_SOURCES, 4: L4_SOURCES, 5: L5_SOURCES, 6: L6_SOURCES, 7: L7_SOURCES, 8: L8_SOURCES, 9: L9_SOURCES }
const BODY: Record<number, () => React.ReactNode> = { 2: () => <L2 />, 3: () => <L3 />, 4: () => <L4 />, 5: () => <L5 />, 6: () => <L6 />, 7: () => <L7 />, 8: () => <L8 />, 9: () => <L9 /> }
const TOOL: Record<number, [string, string, string]> = {
  1: ["round", "Open the round tool", "Abrir la herramienta de ronda"], 2: ["forecast", "Open the forecast", "Abrir la previsión"],
  3: ["round", "Open the round tool", "Abrir la herramienta de ronda"], 4: ["round", "Open the cap table", "Abrir el cap table"],
  5: ["numbers", "Open your numbers", "Abrir tus números"], 6: ["forecast", "Open the forecast", "Abrir la previsión"],
  7: ["funds", "Open use of funds", "Abrir el uso de fondos"], 8: ["forecast", "Open the forecast", "Abrir la previsión"],
  9: ["public", "Open the public-money planner", "Abrir el planificador de dinero público"],
}
/** Lessons whose body is written in Spanish too. The rest show a note and the English text. */
const SPANISH_BODY = new Set([1, 9])


const isList = (h: string) => h === "#learn" || h === ""

/** Opens class n, or the sign-up when that class needs an account and there isn't one. */
function useAccess() {
  const auth = useAuth()
  const free = (n: number) => n === 1 || !auth.enabled || auth.signedIn
  return { free, signedIn: auth.signedIn || !auth.enabled }
}

export function Learn({ onTool, seed }: { onTool: (tab: string) => void; seed?: LessonSeed }) {
  const [hash, setHash] = useState(() => (typeof location !== "undefined" ? location.hash : "#learn"))
  useEffect(() => {
    const on = () => { setHash(location.hash); window.scrollTo(0, 0) }
    window.addEventListener("hashchange", on)
    return () => window.removeEventListener("hashchange", on)
  }, [])
  return isList(hash) ? <Classes /> : <Lesson n={lessonOf(hash)} onTool={onTool} seed={seed} />
}

/** A class window for the hero: the class title, a small chart, one quiz question answered right. */
function ClassShot() {
  const { t } = useLang()
  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      <div className="rounded-[22px] border border-white/60 bg-white/95 p-5 shadow-[0_30px_80px_-30px_hsl(230_34%_5%/.8)]">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground"><span>{t("Class 2 of 9", "Clase 2 de 9")}</span><span className="rounded-full bg-ok-soft px-2 py-0.5 font-sans text-[11px] font-semibold normal-case tracking-normal text-ok">{t("Free", "Gratis")}</span></div>
        <b className="mt-2 block text-[20px] font-bold leading-tight tracking-[-0.03em]">{t("How long will the money last once you hire?", "¿Cuánto te dura el dinero cuando contratas?")}</b>
        <Glyph kind="hire" className="mt-4 h-[84px] w-full" />
        <div className="mt-4 grid gap-2 pb-8 text-[14px]">
          {[[t("8 months", "8 meses"), false], [t("11 months", "11 meses"), true], [t("14 months", "14 meses"), false]].map(([l, ok]) => (
            <div key={String(l)} className={`flex items-center justify-between rounded-xl border px-3 py-2 ${ok ? "border-brand-mint bg-ok-soft font-semibold" : "border-line"}`}>{l}{ok && <span className="text-ok">✓</span>}</div>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-6 -left-3 rounded-2xl bg-brand-blue px-4 py-3 text-white shadow-[0_20px_50px_-20px_hsl(229_87%_40%/.9)] sm:-left-8">
        <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">{t("Your numbers", "Tus números")}</div>
        <div className="text-[18px] font-bold tracking-[-0.02em]">€250k · €18k/{t("mo", "mes")}</div>
      </div>
    </div>
  )
}

/** #learn: the free classes, CoCo-style. A hero with the sign-up, then one card per class with a drawing. */
function Classes() {
  const { es, t } = useLang()
  const { signedIn } = useAccess()
  const title = (m: number) => (es ? MODULES_ES[m].title : MODULES[m - 1].title)
  const blurb = (m: number) => (es ? MODULES_ES[m].blurb : MODULES[m - 1].blurb)
  const steps: [string, string][] = [
    [t("Sign up with your email.", "Regístrate con tu email."), t("No password. We send you a link.", "Sin contraseña. Te enviamos un enlace.")],
    [t("Work it on your numbers.", "Hazla con tus números."), t("Type your cash and spend; every example uses them.", "Escribe tu caja y tu gasto; cada ejemplo los usa.")],
    [t("Check yourself.", "Compruébalo."), t("A short quiz at the end of each class.", "Un test corto al final de cada clase.")],
  ]
  return (
    <main>
      <PageHero kicker={t("Learn · free classes", "Aprende · clases gratis")}
        title={t("Startup finance, in nine free classes.", "Finanzas de startup, en nueve clases gratis.")}
        sub={t("Short classes for pre-seed and seed founders. Each one runs on your own numbers.", "Clases cortas para founders pre-seed y seed. Cada una funciona con tus propios números.")}
        aside={<ClassShot />}>
        {signedIn
          ? <a href={hashFor(1)} className={`${heroCta} no-underline`}>{t("Start class 1", "Empieza la clase 1")}</a>
          : <button type="button" onClick={openSignIn} className={heroCta}>{t("Sign up free", "Regístrate gratis")}</button>}
        {!signedIn && <a href={hashFor(1)} className={heroGhost}>{t("Try class 1 first", "Prueba la clase 1")}</a>}
      </PageHero>

      <section className="gutter py-20 md:py-24" aria-labelledby="classes-title">
        <div className="font-mono text-[12px] uppercase tracking-[0.14em] text-muted-foreground">{t("The classes", "Las clases")}</div>
        <h2 id="classes-title" className="mt-3 max-w-[18ch] text-[clamp(32px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.045em]">{t("One question each. All free.", "Una pregunta cada una. Todas gratis.")}</h2>
        <ol className="mt-10 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map(m => (
            <li key={m.n}>
              <a href={hashFor(m.n)} className="rm-tile group grid h-full content-start gap-4 rounded-[24px] border border-line bg-card p-6 text-foreground no-underline">
                <div className="rounded-[16px] bg-soft p-4"><Glyph kind={LESSON_GLYPH[m.n]} className="h-[64px] w-full" /></div>
                <span className="flex items-center gap-2 font-mono text-[12px] text-muted-foreground">{t("Class", "Clase")} {m.n}<span className="rounded-full bg-ok-soft px-2 py-0.5 font-sans text-[11px] font-semibold text-ok">{t("Free", "Gratis")}</span></span>
                <b className="text-[20px] font-bold leading-tight tracking-[-0.03em]">{title(m.n)}</b>
                <span className="text-[15px] leading-snug text-muted-foreground">{blurb(m.n)}</span>
                <span aria-hidden className="mt-auto text-[20px] transition-transform group-hover:translate-x-1">→</span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-night text-white" aria-labelledby="how-title">
        <div className="gutter py-20 md:py-24">
          <h2 id="how-title" className="text-[clamp(32px,4vw,52px)] font-bold leading-[1.02] tracking-[-0.045em]">{t("How the classes work.", "Cómo funcionan las clases.")}</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map(([h, b], i) => (
              <li key={h} className="grid content-start gap-3 rounded-[24px] border border-white/15 p-6 sm:p-7">
                <span className="font-mono text-[13px] text-white/60">0{i + 1}</span>
                <b className="text-[22px] font-semibold leading-tight tracking-[-0.02em]">{h}</b>
                <span className="text-[15px] leading-relaxed text-white/70">{b}</span>
              </li>
            ))}
          </ol>
          {!signedIn && <button type="button" onClick={openSignIn} className="rm-cta mt-10 rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-navy">{t("Sign up free", "Regístrate gratis")}</button>}
        </div>
      </section>
    </main>
  )
}

/** The sign-up wall on classes 2 to 9 for visitors without an account. */
function SignUpWall({ n }: { n: number }) {
  const { t } = useLang()
  return (
    <div className="grid gap-5 rounded-[24px] bg-night p-7 text-white sm:p-9">
      <Glyph kind={LESSON_GLYPH[n]} dark className="h-[72px] w-full max-w-[260px]" />
      <b className="text-[clamp(24px,3vw,32px)] font-bold leading-tight tracking-[-0.03em]">{t(`Class ${n} is free. Sign up to open it.`, `La clase ${n} es gratis. Regístrate para abrirla.`)}</b>
      <span className="text-[16px] text-white/70">{t("Just your email. We send a sign-in link, no password. All nine classes open.", "Solo tu email. Te enviamos un enlace, sin contraseña. Se abren las nueve clases.")}</span>
      <button type="button" onClick={openSignIn} className="rm-cta justify-self-start rounded-full bg-brand-blue px-6 py-3 text-[15px] font-semibold text-white">{t("Sign up free", "Regístrate gratis")}</button>
    </div>
  )
}

function Lesson({ n, onTool, seed }: { n: number; onTool: (tab: string) => void; seed?: LessonSeed }) {
  const { free } = useAccess()
  const { es, t } = useLang()
  const open = free(n)
  const title = (m: number) => (es ? MODULES_ES[m].title : MODULES[m - 1].title)
  const [tab, labelEn, labelEs] = TOOL[n]

  return (
    <main id="top" className="gutter pb-24 pt-28 md:pt-32">
      <div className="grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
        <nav aria-label={t("Classes", "Clases")} className="grid content-start gap-1 lg:sticky lg:top-24 lg:self-start">
          <a href="#learn" className="kicker mb-2 no-underline">← {t("All classes", "Todas las clases")}</a>
          {MODULES.map(m => (
            <a key={m.n} href={hashFor(m.n)} aria-current={m.n === n ? "page" : undefined}
              className={`grid gap-0.5 rounded-[16px] px-3 py-2.5 text-foreground no-underline ${m.n === n ? "bg-card lift" : "rm-item"}`}>
              <span className="flex items-start gap-2 text-[14px] font-semibold leading-snug"><span className="mt-[2px] font-mono text-[11px] text-muted-foreground">{m.n}</span>{title(m.n)}</span>
            </a>
          ))}
        </nav>

        <article key={n} className="grid min-w-0 gap-10">
          <header className="grid gap-4">
            <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-muted-foreground">{t("Class", "Clase")} {n} {t("of", "de")} {MODULES.length} · {t("free", "gratis")}</span>
            <h1 className="max-w-[20ch] text-[clamp(36px,4.6vw,56px)] font-bold leading-[1.02] tracking-[-0.045em]">{title(n)}</h1>
            <p className="max-w-[58ch] text-[18px] leading-relaxed text-muted-foreground">{es ? SUB_ES[n] : SUB[n]}</p>
          </header>

          {!open ? <SignUpWall n={n} /> : (
            <SourcesProvider value={SOURCES[n]}>
              {es && !SPANISH_BODY.has(n) && <p lang="es" className="rounded-[20px] bg-warn-soft p-5 text-[15px]">Esta clase aún no está traducida. Mientras tanto, la tienes en inglés; los cálculos funcionan igual.</p>}
              {n === 1 ? <L1 seed={seed} /> : BODY[n]()}
              <div className="flex flex-wrap items-center gap-3 rounded-[20px] bg-night px-5 py-4 text-white">
                <BobMark size={28} />
                <span className="min-w-0 flex-1 text-[15px]"><b>{t("Go deeper on your own numbers.", "Profundiza con tus propios números.")}</b> {t("The tool runs the same maths with your full plan.", "La herramienta hace las mismas cuentas con tu plan completo.")}</span>
                <button type="button" onClick={() => onTool(tab)} className="rm-cta rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-navy">{es ? labelEs : labelEn}</button>
              </div>
              <nav aria-label={t("Next class", "Siguiente clase")} className="flex flex-wrap justify-between gap-3 text-[15px]">
                {n > 1 ? <a href={hashFor(n - 1)} className="rm-item rounded-full border border-line bg-card px-4 py-2 font-semibold text-foreground no-underline">← {t("Class", "Clase")} {n - 1}</a> : <span />}
                {n < MODULES.length && <a href={hashFor(n + 1)} className="rm-cta rounded-full bg-brand-blue px-4 py-2 font-semibold text-white no-underline">{t("Class", "Clase")} {n + 1}: {title(n + 1)} →</a>}
              </nav>
              <SourceList sources={SOURCES[n]} />
            </SourcesProvider>
          )}
        </article>
      </div>
    </main>
  )
}
