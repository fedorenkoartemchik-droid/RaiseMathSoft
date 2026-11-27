import { describe, expect, it } from "vitest"
import { CDN, ANALYTICS_SCRIPT, cspDirectives, contentSecurityPolicy, headersFile } from "@/security/headers"

const SUPABASE = "https://abcdefgh.supabase.co"
const parse = (csp: string) => Object.fromEntries(csp.split(";").map(d => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]))

describe("Content-Security-Policy (GitHub-style: deny by default, allow exactly what the app loads)", () => {
  const csp = parse(contentSecurityPolicy({ supabaseUrl: SUPABASE, analytics: true }))

  it("denies everything by default", () => {
    expect(csp["default-src"]).toEqual(["'none'"])
  })
  it("loads fonts and stylesheets from this site only (fonts are self-hosted)", () => {
    expect(csp["font-src"]).toEqual(["'self'"])
    expect(csp["style-src"]).toEqual(["'self'", "'unsafe-inline'"])
  })
  it("never allows inline or eval'd script, wildcards, or whole schemes for scripts", () => {
    for (const bad of ["'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", "'wasm-unsafe-eval'", "*", "https:", "http:", "data:", "blob:"]) {
      expect(csp["script-src"]).not.toContain(bad)
    }
  })
  it("allows third-party scripts by exact file, never by CDN host", () => {
    expect(csp["script-src"]).toEqual(["'self'", CDN.sheetjs.url, CDN.pdfjs.url, CDN.exceljs.url, CDN.pdfjsWorker.url, ANALYTICS_SCRIPT])
    for (const src of csp["script-src"].filter(s => s.startsWith("https://"))) expect(new URL(src).pathname).toMatch(/\.js$/)
    expect(csp["script-src"]).not.toContain("https://cdnjs.cloudflare.com")
  })
  it("starts no workers: pdf.js runs its worker code on the page, loaded with an integrity hash", () => {
    expect(csp).not.toHaveProperty("worker-src") // falls back to default-src 'none'
    expect(csp).not.toHaveProperty("child-src")
  })
  it("connects only to this site, the exact Supabase project and the analytics endpoint", () => {
    expect(csp["connect-src"]).toEqual(["'self'", SUPABASE, "https://cloudflareinsights.com"])
  })
  it("has no wildcard host anywhere", () => {
    expect(contentSecurityPolicy({ supabaseUrl: SUPABASE, analytics: true })).not.toMatch(/\*/)
  })
  it("can't be framed, can't rebase relative URLs, and forms only post back to this site", () => {
    expect(csp["frame-ancestors"]).toEqual(["'none'"])
    expect(csp["base-uri"]).toEqual(["'self'"])
    expect(csp["form-action"]).toEqual(["'self'"])
    expect(csp).not.toHaveProperty("object-src") // covered by default-src 'none'
  })
  it("leaves out Supabase and analytics when the build doesn't use them", () => {
    const d = cspDirectives({})
    expect(d["connect-src"]).toEqual(["'self'"])
    expect(d["script-src"]).not.toContain(ANALYTICS_SCRIPT)
  })
  it("rejects a Supabase URL that isn't a plain origin, rather than widening the policy", () => {
    expect(() => cspDirectives({ supabaseUrl: "https://x.supabase.co; script-src *" })).toThrow()
  })
})

describe("security headers file for Cloudflare Pages", () => {
  const file = headersFile({ supabaseUrl: SUPABASE })
  it("applies the policy and the other security headers to every path", () => {
    expect(file).toMatch(/^\/\*\n/)
    for (const h of ["Content-Security-Policy: default-src 'none'", "Strict-Transport-Security: max-age=31536000; includeSubDomains",
      "X-Content-Type-Options: nosniff", "X-Frame-Options: DENY", "Referrer-Policy: strict-origin-when-cross-origin",
      "Cross-Origin-Opener-Policy: same-origin", "Permissions-Policy: "]) expect(file).toContain(h)
  })
  it("keeps the long cache for fingerprinted assets", () => {
    expect(file).toContain("/assets/*\n  Cache-Control: public, max-age=31536000, immutable")
  })
})

describe("Subresource Integrity for the CDN scripts", () => {
  it("every CDN file carries a SHA-384 hash taken from the bytes cdnjs serves", () => {
    for (const [name, f] of Object.entries(CDN)) {
      expect(f.url, name).toMatch(/^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/.+\.js$/)
      expect(f.integrity, name).toMatch(/^sha384-[A-Za-z0-9+/]{64}$/)
    }
    expect(new Set(Object.values(CDN).map(f => f.integrity)).size).toBe(Object.keys(CDN).length)
  })
})
