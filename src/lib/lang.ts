// The current language, for plain code with no React in it (number formatting, the funding maths, the server
// functions, tests). The React side (provider, hook, switch) is in i18n.tsx and keeps this in step.
export type Lang = "en" | "es"
let current: Lang = "en"
export const setCurrentLang = (l: Lang) => { current = l }
/** The language being rendered. */
export const currentLang = () => current
/** Pick the string for the current language. */
export const tr = (en: string, es: string) => (current === "es" ? es : en)
/** Run `f` with the given language (tests, exports). */
export function withLang<T>(l: Lang, f: () => T): T {
  const prev = current
  current = l
  try { return f() } finally { current = prev }
}
