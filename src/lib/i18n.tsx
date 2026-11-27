// English / Spanish. The visitor picks the language with the EN · ES switch in the nav; the choice is kept in this
// browser. Text is written in place as t("English", "Español") so both versions sit next to each other in the code.
// Plain helpers that format numbers (eur, pct in learn/kit) read the current language through currentLang().
import { createContext, useCallback, useContext, useEffect, useState } from "react"

import { setCurrentLang, type Lang } from "./lang"
export { currentLang, tr, withLang, type Lang } from "./lang"

const KEY = "rm-lang"

function saved(): Lang {
  try { return localStorage.getItem(KEY) === "es" ? "es" : "en" } catch { return "en" }
}

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} })

export function LangProvider({ children, initial }: { children: React.ReactNode; initial?: Lang }) {
  const [lang, set] = useState<Lang>(() => initial ?? saved())
  setCurrentLang(lang)
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const setLang = useCallback((l: Lang) => { set(l); try { localStorage.setItem(KEY, l) } catch { /* private mode: keep it for this visit */ } }, [])
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>
}

export function useLang() {
  const { lang, setLang } = useContext(Ctx)
  const es = lang === "es"
  const t = useCallback((en: string, esText: string) => (es ? esText : en), [es])
  return { lang, es, setLang, t }
}

/** The EN · ES switch. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang()
  return (
    <div role="group" aria-label={lang === "es" ? "Idioma" : "Language"} className={`flex shrink-0 rounded-full border border-line bg-card p-0.5 font-mono text-[12px] font-semibold ${className}`}>
      {(["en", "es"] as const).map(l => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l}
          aria-label={l === "es" ? "Español" : "English"}
          className={`rounded-full px-2 py-1 uppercase ${lang === l ? "bg-ink text-ink-fg" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>
      ))}
    </div>
  )
}

