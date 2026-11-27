import path from "path"
import react from "@vitejs/plugin-react"
import { loadEnv, type Plugin } from "vite"
import { defineConfig } from "vitest/config"
import { headersFile } from "./src/security/headers.ts"

/** Writes dist/_headers (the Content-Security-Policy and other security headers) from src/security/headers.ts. */
function securityHeaders(env: Record<string, string>): Plugin {
  return {
    name: "raise-maths-security-headers",
    apply: "build",
    generateBundle() {
      const source = headersFile({ supabaseUrl: env.VITE_SUPABASE_URL || undefined, analytics: !!env.VITE_CF_ANALYTICS_TOKEN })
      this.emitFile({ type: "asset", fileName: "_headers", source })
    },
  }
}

/** Preloads the fonts the first screen uses (body text and the serif headline), so the headline doesn't wait for the
 *  stylesheet to be parsed before its font starts downloading. Font files are hashed, so this runs on the built bundle. */
const FIRST_SCREEN_FONTS = /^assets\/(geist-latin-wght-normal|instrument-serif-latin-400-normal|instrument-serif-latin-400-italic)-[\w-]+\.woff2$/
function preloadFonts(): Plugin {
  return {
    name: "raise-maths-preload-fonts",
    apply: "build",
    transformIndexHtml: { order: "post", handler(_html, ctx) {
      return Object.keys(ctx.bundle ?? {}).filter(f => FIRST_SCREEN_FONTS.test(f)).map(f => ({
        tag: "link", attrs: { rel: "preload", href: `/${f}`, as: "font", type: "font/woff2", crossorigin: "" }, injectTo: "head" as const,
      }))
    } },
  }
}

// The single-file edition (scripts/build-single-file.mjs) sets RM_SINGLE=1: it needs exactly one script, so no chunks.
const single = process.env.RM_SINGLE === "1"

/** Long-lived vendor and data chunks: they change rarely, so returning visitors keep them cached across deploys. */
function chunkFor(id: string): string | undefined {
  if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react"
  if (/node_modules\/@supabase\//.test(id)) return "supabase"   // loaded only when sign-in is needed (src/lib/auth.tsx)
  if (/src\/lib\/(cases|real-cases|spain|benchmarks)\.ts$/.test(id)) return "case-data"   // spain-data.ts is never in the site bundle
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), securityHeaders(loadEnv(mode, process.cwd(), "VITE_")), ...(single ? [] : [preloadFonts()])],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  // __DEMO__ is true only in the single-file demo (scripts/build-single-file.mjs), which has no server: it unlocks Pro and
  // embeds the paid data. Everywhere else it is the constant false, so the bundler drops the demo code and its imports.
  define: { __DEMO__: "false" },
  build: single ? undefined : { rollupOptions: { output: { manualChunks: chunkFor } } },
  test: { environment: "node" },
}))
