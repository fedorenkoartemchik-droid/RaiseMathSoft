import { describe, expect, it } from "vitest"
import { withLang } from "./i18n"
import { MODULES, LESSON1_QUIZ, STAGE_FOR } from "./lessons"
import { L9_QUIZ } from "./lesson-content"
import { LESSON1_QUIZ_ES, L9_QUIZ_ES, MODULES_ES, REAL_ROUNDS_ES, STAGE_ES, SUB_ES, VERDICT_ES } from "./lessons-es"
import { REAL_ROUNDS, VERDICT_TEXT } from "./lessons"
import { displayOrder, eur, fx, mo, num, pct } from "../components/learn/kit"
import { neotecGrant } from "./funding-stack"

describe("Spanish Learn text stays in step with the English", () => {
  it("every lesson has a Spanish title, blurb and intro", () => {
    for (const m of MODULES) {
      expect(MODULES_ES[m.n]?.title, `lesson ${m.n}`).toBeTruthy()
      expect(MODULES_ES[m.n]?.blurb).toBeTruthy()
      expect(SUB_ES[m.n]).toBeTruthy()
    }
  })
  it("lesson 1 stages, verdicts and real rounds are all translated", () => {
    for (const s of STAGE_FOR) expect(STAGE_ES[s.built].label).toBeTruthy()
    for (const v of Object.keys(VERDICT_TEXT)) expect(VERDICT_ES[v as keyof typeof VERDICT_ES].title).toBeTruthy()
    for (const r of REAL_ROUNDS) expect(REAL_ROUNDS_ES[r.name]?.note).toBeTruthy()
  })
  it.each([["lesson 1", LESSON1_QUIZ, LESSON1_QUIZ_ES], ["lesson 9", L9_QUIZ, L9_QUIZ_ES]])("%s quiz: same questions, same right answers", (_, en, es) => {
    expect(es.length).toBe(en.length)
    es.forEach((q, i) => {
      expect(q.answer, `question ${i + 1}`).toBe(en[i].answer)
      expect(q.options.length).toBe(en[i].options.length)
      q.options.forEach((o, j) => expect(o.why.startsWith("¡Correcto!"), `q${i + 1} option ${j + 1}`).toBe(j === q.answer))
    })
  })
})

describe("quiz options are rotated so the right answer moves around", () => {
  it("each rotation is a permutation", () => {
    for (let q = 0; q < 8; q++) expect([...displayOrder(q, 4)].sort()).toEqual([0, 1, 2, 3])
  })
  it("a quiz whose answers are all A shows them on at least three different letters", () => {
    const letters = new Set(L9_QUIZ.map((q, i) => displayOrder(i, 4).indexOf(q.answer)))
    expect(letters.size).toBeGreaterThanOrEqual(3)
  })
})

describe("numbers", () => {
  it("English formats", () => withLang("en", () => {
    expect(eur(60_000)).toBe("€60k")
    expect(eur(1_500_000)).toBe("€1.5M")
    expect(eur(500)).toBe("€500")
    expect(pct(0.07239, 2)).toBe("7.24%")
    expect(mo(12.04)).toBe("12 months")
  }))
  it("Spanish formats: decimal comma, symbol after, space before %", () => withLang("es", () => {
    expect(eur(60_000)).toBe("60 k€")
    expect(eur(1_500_000)).toBe("1,5 M€")
    expect(eur(500)).toBe("500 €")
    expect(eur(-25_000)).toBe("−25 k€")
    expect(eur(157_034, "£")).toBe("157 k£")
    expect(pct(0.07239, 2)).toBe("7,24 %")
    expect(fx(22.8, 1)).toBe("22,8")
    expect(mo(12.04)).toBe("12 meses")
  }))
  it("reads what founders type in either convention", () => {
    expect(num("60000")).toBe(60_000)
    expect(num("60,000")).toBe(60_000)
    expect(num("60.000")).toBe(60_000)
    expect(num("1.5")).toBe(1.5)
    expect(num("1,5")).toBe(1.5)
    expect(num("1.234.567")).toBe(1_234_567)
    expect(num("1,234.5")).toBe(1234.5)
    expect(num("1.234,5")).toBe(1234.5)
    expect(num("€ 25.000")).toBe(25_000)
    expect(num("")).toBe(null)
  })
  it("Neotec reasons come back in the current language", () => {
    const en = withLang("en", () => neotecGrant({ ageMonths: 2, capital: 3000, tech: true, budget: 300_000, phd: false }).why)
    const es = withLang("es", () => neotecGrant({ ageMonths: 2, capital: 3000, tech: true, budget: 300_000, phd: false }).why)
    expect(en[0]).toMatch(/must be between/)
    expect(es[0]).toMatch(/debe tener entre/)
  })
})
