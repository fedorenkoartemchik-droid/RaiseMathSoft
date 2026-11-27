// The floating pill nav: a rounded bar that hovers over the page, a soft bubble that springs in behind the item you
// point at, and a "Product" menu listing the four things you can use, with the other tools in a row below. Springs only on the chrome;
// reduced motion turns them off (index.css, "playful chrome"). Closes on Escape, outside click, or picking an item.
import { useEffect, useRef, useState } from "react"
import { Logo, LogoMark } from "@/components/Logo"
import { AccountButton } from "@/components/SignIn"
import { startFree } from "@/components/Home"
import { LangSwitch, useLang } from "@/lib/i18n"

type Go = (target: string) => void
// Each label as [English, Spanish].
type T2 = [string, string]
// The four things you can use, as CoCo lists products: one line each. The rest of the tools sit in a small row below.
const PRODUCTS: { t: T2; d: T2; to: string }[] = [
  { t: ["Cash forecast", "Previsión de caja"], d: ["How long the money lasts, month by month", "Cuánto dura el dinero, mes a mes"], to: "forecast" },
  { t: ["Round & cap table", "Ronda y cap table"], d: ["What you give away, and who can lead", "Lo que cedes y quién puede liderar"], to: "round" },
  { t: ["Public money (Spain)", "Dinero público (España)"], d: ["ENISA loan and Neotec grant next to the round", "Préstamo ENISA y subvención Neotec junto a la ronda"], to: "public" },
  { t: ["Investor one-pager", "One-pager para inversores"], d: ["One page and an Excel file for investors", "Una página y un Excel para inversores"], to: "pitch" },
]
const MORE: { t: T2; to: string }[] = [
  { t: ["Your numbers", "Tus números"], to: "numbers" }, { t: ["Use of funds", "Uso de fondos"], to: "funds" },
  { t: ["Benchmarks", "Benchmarks"], to: "compare" }, { t: ["Real cases", "Casos reales"], to: "cases" },
  { t: ["Data desk", "Datos"], to: "#data-desk" }, { t: ["Ask Bob", "Pregunta a Bob"], to: "bob" },
]

export function FloatingNav({ go }: { go: Go }) {
  const { es, t } = useLang()
  const L = (x: T2) => (es ? x[1] : x[0])
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus() } }
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false) }
    window.addEventListener("keydown", onKey); window.addEventListener("mousedown", onDown)
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onDown) }
  }, [open])

  const pick = (to: string) => { setOpen(false); if (to.startsWith("#")) location.hash = to.slice(1); else go(to) }
  const item = "rm-item rounded-full px-2.5 py-2.5 sm:px-3.5 text-[15px] font-medium text-foreground"

  return (
    <div ref={wrap} className="sticky top-[calc(10px+env(safe-area-inset-top,0px))] z-40 h-0 px-[max(12px,env(safe-area-inset-left,0px))] pt-2.5">
      <header className="mx-auto flex max-w-[1180px] items-center gap-1.5 rounded-full border border-line bg-white/85 py-1.5 pl-4 pr-1.5 shadow-[0_18px_40px_-24px_hsl(230_34%_11%/.4)] backdrop-blur-md">
        <a href="#top" className="mr-2 flex shrink-0 items-center no-underline" aria-label={t("raise/maths home", "raise/maths, inicio")}>
          {/* phones: the mark alone, so Tools, Sign in and Start free fit on one line without overlapping */}
          <span className="sm:hidden"><LogoMark /></span><span className="hidden sm:inline-flex"><Logo /></span>
        </a>
        <nav className="flex min-w-0 flex-1 items-center gap-0.5" aria-label={t("Main", "Principal")}>
          <button ref={trigger} type="button" aria-expanded={open} aria-controls="rm-tools" onClick={() => setOpen(o => !o)} className={`${item} flex items-center gap-1.5 font-semibold`}>
            {t("Product", "Producto")}
            <svg className="rm-chev" style={{ transform: open ? "rotate(180deg)" : undefined }} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
          <a href="#learn" onClick={() => setOpen(false)} className={`${item} flex items-center gap-1.5 no-underline`}>{t("Learn", "Aprende")}<span className="hidden rounded-full bg-ok-soft px-1.5 py-0.5 text-[11px] font-semibold text-ok lg:inline">{t("Free", "Gratis")}</span></a>
          <a href="#accelerators" onClick={() => setOpen(false)} className={`${item} hidden no-underline md:block`}>{t("For programmes", "Para programas")}</a>
          <a href="#pricing" onClick={() => setOpen(false)} className={`${item} hidden no-underline md:block`}>{t("Pricing", "Precios")}</a>
        </nav>
        <LangSwitch className="hidden sm:flex" />
        <div className="flex shrink-0 items-center gap-1"><AccountButton /></div>
        <button type="button" onClick={() => { setOpen(false); startFree() }} className="rm-cta shrink-0 rounded-full bg-brand-blue px-3.5 py-2.5 text-[15px] font-semibold text-white sm:px-5">{t("Start free", "Empieza gratis")}</button>
      </header>

      {open && (
        <div id="rm-tools" className="rm-menu mx-auto mt-2.5 grid max-h-[calc(100vh-110px)] max-w-[560px] gap-1 overflow-y-auto rounded-[28px] border border-line bg-white p-3 shadow-[0_40px_80px_-40px_hsl(230_34%_11%/.5)] sm:p-4">
          {PRODUCTS.map(it => (
            <button key={it.t[0]} type="button" onClick={() => pick(it.to)} className="rm-item grid gap-0.5 rounded-[18px] px-4 py-3 text-left">
              <b className="text-[17px] font-semibold">{L(it.t)}</b>
              <span className="text-[14px] leading-snug text-muted-foreground">{L(it.d)}</span>
            </button>
          ))}
          <div className="mt-1 flex flex-wrap gap-x-1 gap-y-0.5 border-t border-line px-1 pt-3">
            {MORE.map(it => <button key={it.t[0]} type="button" onClick={() => pick(it.to)} className="rm-item rounded-full px-3 py-1.5 text-[14px] text-muted-foreground hover:text-foreground">{L(it.t)}</button>)}
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-soft px-4 py-3 md:hidden">
            <a href="#accelerators" onClick={() => setOpen(false)} className="text-[14px] font-semibold no-underline">{t("For programmes", "Para programas")}</a>
            <a href="#pricing" onClick={() => setOpen(false)} className="text-[14px] font-semibold no-underline">{t("Pricing", "Precios")}</a>
            <span className="sm:hidden"><LangSwitch /></span>
          </div>
        </div>
      )}
    </div>
  )
}
