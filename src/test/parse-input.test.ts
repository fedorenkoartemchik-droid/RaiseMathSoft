import { describe, expect, it } from "vitest"
import { cleanDecimal, moneyChars, needsRawText, parseMoney } from "@/lib/parse-input"

describe("parseMoney", () => {
  it.each([
    ["250000", 250000], ["250,000", 250000], ["9.500", 9500], ["  42  ", 42], ["", 0], ["abc", 0],
    ["250k", 250000], ["250K", 250000], ["1.5m", 1500000], ["1,5m", 1500000], ["2.25k", 2250], ["1,250k", 1250000],
    ["1.000.000", 1000000], ["k", 0], ["999999999999999", 999999999999],
  ])("%s → %d", (raw, want) => expect(parseMoney(raw)).toBe(want))
})

describe("cleanDecimal", () => {
  it.each([["12,5", 12.5], ["2.5", 2.5], ["72.5%", 72.5], ["abc", 0], ["1.2.3", 1.23]])("%s → %d", (raw, want) => expect(cleanDecimal(raw).value).toBe(want))
})

describe("money typing", () => {
  it("keeps the text while a decimal or suffix is being typed", () => {
    expect(needsRawText("1.")).toBe(true)
    expect(needsRawText("1,5")).toBe(true)
    expect(needsRawText("250k")).toBe(true)
    expect(needsRawText("250,000")).toBe(false)
    expect(needsRawText("250")).toBe(false)
  })
  it("drops anything after the suffix", () => expect(moneyChars("1.5mxyz")).toBe("1.5m"))
})
