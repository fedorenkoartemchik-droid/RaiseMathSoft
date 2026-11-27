import { describe, expect, it } from "vitest"
import { pdfTextChars } from "@/lib/importer"

describe("deck importer", () => {
  it("counts a PDF's real text without the page headers it adds", () => {
    expect(pdfTextChars("\n\n## Page 1\nRevenue 2025\n\n## Page 2\nAgape")).toBe("Revenue2025Agape".length)
  })
  it("a text deck full of a/e/g/P letters and digits is not mistaken for a scanned one", () => {
    const page = "Paying users grew 25% a month; page views reached 1,200,000 in April 2026. "
    const text = `\n\n## Page 1\n${page.repeat(4)}` // 248 real characters; the old regex counted about 140
    expect(pdfTextChars(text)).toBeGreaterThan(200)
  })
})
