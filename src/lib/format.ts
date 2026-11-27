/** Benchmark market: decides dilution bands and which instruments make sense. */
export type Region = "uk" | "eu" | "us"

export type Currency = { code: string; sym: string; name: string }

/** Amounts are typed in the chosen currency. Switching currency in the tool converts them (convertInputs in model.ts). */
export const CURRENCIES: Currency[] = [
  { code: "GBP", sym: "£", name: "British pounds" },
  { code: "EUR", sym: "€", name: "euros" },
  { code: "USD", sym: "$", name: "US dollars" },
  { code: "CHF", sym: "CHF ", name: "Swiss francs" },
  { code: "SEK", sym: "SEK ", name: "Swedish kronor" },
  { code: "PLN", sym: "zł ", name: "Polish złoty" },
  { code: "CAD", sym: "C$", name: "Canadian dollars" },
  { code: "AUD", sym: "A$", name: "Australian dollars" },
  { code: "SGD", sym: "S$", name: "Singapore dollars" },
  { code: "HKD", sym: "HK$", name: "Hong Kong dollars" },
  { code: "AED", sym: "AED ", name: "UAE dirhams" },
  { code: "INR", sym: "₹", name: "Indian rupees" },
  { code: "JPY", sym: "¥", name: "Japanese yen" },
  { code: "CNY", sym: "CN¥", name: "Chinese yuan" },
  { code: "UAH", sym: "₴", name: "Ukrainian hryvnias" },
]
export const currency = (code: string) => CURRENCIES.find(c => c.code === code) ?? CURRENCIES[0]
export const DEFAULT_CCY: Record<Region, string> = { uk: "GBP", eu: "EUR", us: "USD" }

/** Full amount with thousands separators: £790,000 */
export const money = (x: number, sym: string) =>
  !isFinite(x) ? "—" : (x < 0 ? "−" : "") + sym + Math.round(Math.abs(x)).toLocaleString("en-GB")

/** Compact amount for tight spaces (orbit chips): £750k, £1.2M */
export const compact = (x: number, sym: string) => {
  if (!isFinite(x)) return "—"
  const a = Math.abs(x)
  if (a >= 1e9) return sym + (x / 1e9).toFixed(1).replace(/\.0$/, "") + "B"
  if (a >= 1e6) return sym + (x / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M"
  if (a >= 1e3) return sym + Math.round(x / 1e3).toLocaleString("en-GB") + "k"
  return sym + Math.round(x)
}

export const pct = (x: number, d = 1) => (isFinite(x) ? (x * 100).toFixed(d) + "%" : "—")
export const months = (x: number) => (isFinite(x) ? x.toFixed(1).replace(/\.0$/, "") : "∞")
export const int = (x: number) => Math.round(x).toLocaleString("en-GB")

/** A safe file-name stem from a company name: "Blckout Ltd." → "blckout-ltd". */
export const fileStem = (s: string) => s.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "startup"
