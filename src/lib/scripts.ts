// Loads the third-party scripts listed in src/security/headers.ts, each with its Subresource Integrity hash: the browser
// refuses a file whose bytes don't match, so an altered CDN file never runs. One load per file, shared by every caller.
import type { CdnFile } from "@/security/headers"

const loading = new Map<string, Promise<void>>()

/** Resolves once the script has run; rejects if it is blocked, unreachable, or fails its integrity check. */
export function loadScript({ url, integrity }: CdnFile): Promise<void> {
  let done = loading.get(url)
  if (!done) {
    done = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script")
      s.src = url
      s.integrity = integrity
      s.crossOrigin = "anonymous"      // integrity on a cross-origin script needs a CORS request (cdnjs allows it)
      s.referrerPolicy = "no-referrer"
      s.onload = () => resolve()
      s.onerror = () => { loading.delete(url); s.remove(); reject(new Error(`Couldn't load ${url}: blocked, offline, or it failed its integrity check.`)) }
      document.head.appendChild(s)
    })
    loading.set(url, done)
  }
  return done
}
