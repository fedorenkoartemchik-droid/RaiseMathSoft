// Builds the single-file edition: one self-contained index.html to publish as a Claude artifact.
// Inside Claude it uses Claude's own `sample` and `downloads` capabilities (src/lib/runtime.ts). Sign-in, saving to an
// account and the /api server are left out: an artifact has no server. The hosted site is the normal `npm run build`.
//
//   npm run build:single     → dist-single/index.html
//
// When publishing it as an artifact, declare capabilities {sample: {images: true}, downloads: true}
// (images: Bob reads scanned decks). Republishing to an existing artifact keeps its declaration.
import { build } from "vite"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const OUT = "dist-single"
const TMP = join(OUT, ".build")

// built without Supabase or analytics whatever .env files say, so sign-in stays hidden and nothing calls this site's server
process.env.RM_SINGLE = "1"   // vite.config.ts: no vendor/data chunks, one script
// The site self-hosts its fonts (Fontsource CSS imported in main.tsx). A single file can't carry the font files, so
// those imports become empty here and the Google Fonts stylesheet is linked instead, as before.
const noFontsource = {
  name: "single-file-no-fontsource",
  enforce: "pre",
  resolveId: id => id.startsWith("@fontsource") ? "\0empty-font.css" : null,
  load: id => id === "\0empty-font.css" ? "" : null,
}
await build({
  logLevel: "warn",
  plugins: [noFontsource],
  build: { outDir: TMP, emptyOutDir: true, rollupOptions: { output: { inlineDynamicImports: true } } },
  define: {
    "import.meta.env.VITE_SUPABASE_URL": "undefined",
    "import.meta.env.VITE_SUPABASE_ANON_KEY": "undefined",
    "import.meta.env.VITE_CF_ANALYTICS_TOKEN": "undefined",
    // no server here, so the demo unlocks Pro and carries the Spanish benchmarks itself (src/lib/paid.tsx)
    __DEMO__: "true",
  },
})

const asset = path => readFileSync(join(TMP, path.replace(/^\//, "")), "utf8")
let html = readFileSync(join(TMP, "index.html"), "utf8")
let inlined = 0
// a "</script" inside the code would end the inline script early; "<\/script" means the same in JS strings and regexes
html = html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, src) => {
  inlined++
  return `<script type="module">${asset(src).replace(/<\/script/gi, "<\\/script")}</script>`
})
html = html.replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/, (_, href) => {
  inlined++
  return `<style>${asset(href).replace(/<\/style/gi, "<\\/style")}</style>`
})
html = html.replace(/<link rel="icon" href="\/favicon\.svg"[^>]*>/, () =>
  `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(readFileSync("public/favicon.svg", "utf8"))}" />`)
html = html.replace("<head>", '<head>\n    <meta name="claude:viewport-fit-sides" content="cover" />')
html = html.replace("</head>", '    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&display=swap" />\n  </head>')

if (inlined !== 2) throw new Error(`expected to inline 1 script and 1 stylesheet, inlined ${inlined}: has the build output changed?`)
if (/\s(?:src|href)="\/(?!\/)/.test(html)) throw new Error("the single file still points at a local file")

mkdirSync(OUT, { recursive: true })
writeFileSync(join(OUT, "index.html"), html)
rmSync(TMP, { recursive: true, force: true })
console.log(`${join(OUT, "index.html")}  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`)
