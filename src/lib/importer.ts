// Reads a deck, spreadsheet or screenshot and pulls out the numbers the model needs.
// Parsing happens in the browser; the reading is done by Claude through the artifact's sample capability.
import type { Inputs } from "@/lib/model"
import { CDN } from "@/security/headers"
import { loadScript } from "@/lib/scripts"

export type Found = { key: keyof Inputs; value: number; where: string; quote: string; confidence: "high" | "medium" | "low" }
export type ImportResult = { file: string; found: Found[]; notes: string; currency?: string; company?: string }

const FIELDS: { key: keyof Inputs; ask: string }[] = [
  { key: "raise", ask: "amount being raised in this round (the ask)" },
  { key: "pre", ask: "pre-money valuation (if only post-money or a SAFE cap is given, put that and say so in the quote)" },
  { key: "cash", ask: "cash in the bank now" },
  { key: "mrr", ask: "monthly recurring revenue today (convert ARR ÷ 12; 0 if pre-revenue)" },
  { key: "growth", ask: "monthly revenue growth rate in percent (convert annual or weekly if needed)" },
  { key: "margin", ask: "gross margin in percent" },
  { key: "costs", ask: "total monthly operating costs or monthly burn before revenue" },
  { key: "costGrowth", ask: "planned monthly cost growth in percent" },
  { key: "revStart", ask: "months from now until first revenue (0 if already earning)" },
  { key: "revStartMrr", ask: "expected monthly revenue in the first paid month" },
  { key: "target", ask: "monthly revenue milestone targeted for the next round" },
  { key: "window", ask: "months the next fundraise is expected to take" },
  { key: "pool", ask: "option pool percent after the round" },
]

export type Parsed = { text?: string; images?: Blob[]; kind: string }

/** Characters of real text in extracted PDF text, without the "## Page N" headers parseFile adds or whitespace. */
export const pdfTextChars = (text: string) => text.replace(/## Page \d+/g, "").replace(/\s/g, "").length

/** Turn a file into text (or page images for scanned PDFs). */
export async function parseFile(file: File, allowImages: boolean): Promise<Parsed> {
  const name = file.name.toLowerCase()
  if (/\.(csv|txt|md|json)$/.test(name)) return { kind: "text", text: (await file.text()).slice(0, 60000) }
  if (/\.(xlsx|xls)$/.test(name)) {
    await loadScript(CDN.sheetjs)
    const XLSX = (window as any).XLSX
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" })
    const text = wb.SheetNames.map((n: string) => `## Sheet: ${n}\n` + XLSX.utils.sheet_to_csv(wb.Sheets[n])).join("\n\n")
    return { kind: "spreadsheet", text: text.slice(0, 60000) }
  }
  if (/\.pdf$/.test(name)) {
    // pdf.js, then its worker code as a script on the page (both integrity-checked). With the worker code already on
    // the page pdf.js uses it there and starts no Worker; workerSrc stays unset, so it can never fall back to an
    // unchecked importScripts() worker.
    await loadScript(CDN.pdfjs)
    await loadScript(CDN.pdfjsWorker)
    const pdfjs = (window as any).pdfjsLib
    // isEvalSupported: false closes CVE-2024-4367 (script execution from a crafted font) in this pdf.js version,
    // on top of the CSP, which also blocks eval in production
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise
    const pages = Math.min(doc.numPages, 30)
    let text = ""
    for (let p = 1; p <= pages; p++) {
      const page = await doc.getPage(p)
      const c = await page.getTextContent()
      text += `\n\n## Page ${p}\n` + c.items.map((i: any) => i.str).join(" ")
    }
    if (pdfTextChars(text) > 200 || !allowImages) return { kind: "deck", text: text.slice(0, 60000) }
    // scanned deck: rasterise the first pages
    const images: Blob[] = []
    for (let p = 1; p <= Math.min(pages, 8); p++) {
      const page = await doc.getPage(p)
      const vp = page.getViewport({ scale: 1.2 })
      const canvas = document.createElement("canvas"); canvas.width = vp.width; canvas.height = vp.height
      await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise
      const blob: Blob = await new Promise(r => canvas.toBlob(b => r(b!), "image/jpeg", 0.85))
      images.push(blob)
    }
    return { kind: "deck", images }
  }
  if (/\.(png|jpe?g|webp|gif)$/.test(name)) {
    if (!allowImages) throw new Error("This page can't send images to Claude here. Upload a PDF, CSV or spreadsheet instead.")
    return { kind: "screenshot", images: [file] }
  }
  throw new Error("Use a PDF, CSV, XLSX/XLS, TXT or an image.")
}

/** Ask Claude for the numbers. Every value comes with the quote it was read from. */
export async function extract(sample: any, file: File, parsed: Parsed): Promise<ImportResult> {
  const prompt = `You are reading a founder's ${parsed.kind} ("${file.name}") to fill a fundraising model. Extract ONLY numbers that are actually stated or directly computable (e.g. ARR ÷ 12). Never invent or estimate a missing number.

Fields (JSON key: meaning):
${FIELDS.map(f => `- ${f.key}: ${f.ask}`).join("\n")}

Return JSON only, with this shape:
{"company": string|null, "currency": ISO code or symbol or null,
 "found": [{"key": one of the field keys, "value": number, "where": "page/sheet/cell", "quote": "the exact words or cells the number came from", "confidence": "high"|"medium"|"low"}],
 "notes": "one or two sentences on what was missing or ambiguous"}
Percentages as plain numbers (12 for 12%). Money as plain numbers in the document's currency, no symbols.${parsed.text ? `\n\nDOCUMENT:\n${parsed.text}` : "\n\nThe document is attached as images."}`
  const out: any = await sample.json(prompt, { cache: false, images: parsed.images, modelTier: "default" })
  const keys = new Set(FIELDS.map(f => f.key))
  const found: Found[] = (Array.isArray(out?.found) ? out.found : [])
    .filter((f: any) => keys.has(f?.key) && isFinite(Number(f?.value)))
    .map((f: any) => ({ key: f.key, value: Number(f.value), where: String(f.where ?? ""), quote: String(f.quote ?? "").slice(0, 200), confidence: ["high", "medium", "low"].includes(f.confidence) ? f.confidence : "medium" }))
  return { file: file.name, found, notes: String(out?.notes ?? ""), currency: out?.currency ?? undefined, company: out?.company ?? undefined }
}
