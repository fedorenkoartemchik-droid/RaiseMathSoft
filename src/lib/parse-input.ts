// How typed numbers are read. Founders type "250k", "1.5m", "1,5m" or "12,5" (European decimal comma),
// and each of those has to mean what they meant, not 250, 15 or 125.

const MULT: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 }

/** Money: dots, commas and spaces are thousands separators, except before a k/m/b suffix, where a separator
 *  followed by 1–2 digits at the end is the decimal point ("1.5m", "1,5m", "2.25k"). */
export function parseMoney(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "")
  const suf = s.match(/^([\d.,]*\d)?([kmb])$/)
  if (suf) {
    const body = suf[1] ?? ""
    if (!body) return 0
    const dec = body.match(/^(.*?)[.,](\d{1,2})$/)
    const n = dec ? Number(dec[1].replace(/[.,]/g, "") + "." + dec[2]) : Number(body.replace(/[.,]/g, ""))
    return isFinite(n) ? Math.round(n * MULT[suf[2]]) : 0
  }
  const digits = s.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12)
  return digits ? Number(digits) : 0
}

/** True while the text is still being typed in a form that the live comma formatting would destroy
 *  (a decimal before a suffix, or the suffix itself). Plain digits are formatted as you type. */
export const needsRawText = (raw: string) => /[kmb.]/i.test(raw) || /,\d{0,2}$/.test(raw.trim())

/** What a money field may hold while typing: digits, separators and one suffix letter. */
export const moneyChars = (raw: string) => raw.replace(/[^0-9.,kmbKMB\s]/g, "").replace(/([kmbKMB]).*$/, "$1").slice(0, 20)

/** Percentages and other decimals: a comma is a decimal point ("12,5" is 12.5). */
export function cleanDecimal(raw: string): { text: string; value: number } {
  const text = raw.replace(/,/g, ".").replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1")
  const v = parseFloat(text)
  return { text, value: isFinite(v) ? v : 0 }
}

export const withCommas = (n: number | string) => (n === "" ? "" : Number(n).toLocaleString("en-GB"))
