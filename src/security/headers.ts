// Security headers for the hosted site, as code. vite.config.ts writes them into dist/_headers at build time, and
// Cloudflare Pages serves the static site with them. The /api routes set their own (functions/_lib/security.ts):
// Pages doesn't apply _headers to Functions responses.
//
// The Content-Security-Policy follows GitHub's approach: deny everything by default (default-src 'none'), then allow,
// directive by directive, exactly what the app loads. No inline or eval'd script. Third-party scripts are allowed by
// exact file, never by host: a whole CDN host would let an injected tag load any old library from it to get round
// the policy. The code that loads those files imports the URLs from here, so the two can't drift apart.
//
// Each file also carries a Subresource Integrity hash: the browser refuses it unless its bytes are exactly the ones
// hashed, so a compromised or altered CDN file can't run. The hashes were computed from the files as cdnjs serves
// them, which are byte-identical to the npm packages of the same versions (xlsx@0.18.5, pdfjs-dist@3.11.174, exceljs@4.4.0).
// After changing a version, run `npm run check:sri` to download the files and print their hashes.

export type CdnFile = { url: string; integrity: string }

/** Third-party scripts the app loads on demand: the spreadsheet library, and pdf.js for reading decks. */
export const CDN = {
  sheetjs: {
    url: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
    integrity: "sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw",
  },
  pdfjs: {
    url: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
    integrity: "sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e",
  },
  // writes the styled cash-flow workbook (SheetJS's free edition can't save styles or images)
  exceljs: {
    url: "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js",
    integrity: "sha384-Pqp51FUN2/qzfxZxBCtF0stpc9ONI6MYZpVqmo8m20SoaQCzf+arZvACkLkirlPz",
  },
  // loaded as a script on the page, not as a Worker: importScripts() in a worker can't check integrity
  pdfjsWorker: {
    url: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
    integrity: "sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2",
  },
} as const satisfies Record<string, CdnFile>

/** Cloudflare Web Analytics (cookie-free), only when VITE_CF_ANALYTICS_TOKEN is set. */
export const ANALYTICS_SCRIPT = "https://static.cloudflareinsights.com/beacon.min.js"
const ANALYTICS_ENDPOINT = "https://cloudflareinsights.com"

export type CspOptions = {
  supabaseUrl?: string   // VITE_SUPABASE_URL: sign-in and saved companies talk to this exact project
  analytics?: boolean    // whether the analytics beacon is configured
}

/** The policy, directive by directive. */
export function cspDirectives({ supabaseUrl, analytics = false }: CspOptions = {}): Record<string, string[]> {
  const supabase = supabaseUrl ? origin(supabaseUrl) : null
  return {
    "default-src": ["'none'"],
    "script-src": ["'self'", ...Object.values(CDN).map(f => f.url), ...(analytics ? [ANALYTICS_SCRIPT] : [])],
    // no worker-src: the app starts no workers (pdf.js runs its worker code on the page), so default-src 'none' applies
    // like GitHub, inline styles stay allowed: charts and the one-pager preview set style attributes
    "style-src": ["'self'", "'unsafe-inline'"],
    "font-src": ["'self'"],   // fonts are self-hosted (Fontsource), so no Google Fonts hosts
    "img-src": ["'self'", "data:", "blob:"],
    "connect-src": ["'self'", ...(supabase ? [supabase] : []), ...(analytics ? [ANALYTICS_ENDPOINT] : [])],
    "manifest-src": ["'self'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    "upgrade-insecure-requests": [],
  }
}

/** A configured URL reduced to its origin; anything that isn't a plain http(s) origin is refused, not let through. */
function origin(url: string): string {
  const u = new URL(url)
  if (!/^https?:$/.test(u.protocol) || /[\s;,'"]/.test(url)) throw new Error(`Not a usable origin for the CSP: ${url}`)
  return u.origin
}

export const contentSecurityPolicy = (o: CspOptions = {}) =>
  Object.entries(cspDirectives(o)).map(([name, values]) => [name, ...values].join(" ")).join("; ")

/** Every security header for the static site, besides the CSP. */
export const STATIC_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",                       // for browsers that predate frame-ancestors
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()",
}

/** The Cloudflare Pages _headers file: the policy and headers on every path, and a long cache for hashed assets. */
export function headersFile(o: CspOptions = {}): string {
  const all = { ...STATIC_HEADERS, "Content-Security-Policy": contentSecurityPolicy(o) }
  return ["/*", ...Object.entries(all).map(([k, v]) => `  ${k}: ${v}`), "", "/assets/*", "  Cache-Control: public, max-age=31536000, immutable", ""].join("\n")
}
