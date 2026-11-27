// Downloads every CDN script listed in src/security/headers.ts and checks it against its Subresource Integrity hash.
// Run after changing a library version: a wrong hash makes the browser refuse the script in production.
//   npm run check:sri
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"

const source = readFileSync(new URL("../src/security/headers.ts", import.meta.url), "utf8")
const files = [...source.matchAll(/url: "([^"]+)",\s*integrity: "([^"]+)"/g)].map(([, url, integrity]) => ({ url, integrity }))
if (!files.length) throw new Error("no CDN files found in src/security/headers.ts")

let bad = 0
for (const { url, integrity } of files) {
  const res = await fetch(url)
  if (!res.ok) { console.log(`FAIL  ${url}: HTTP ${res.status}`); bad++; continue }
  const actual = "sha384-" + createHash("sha384").update(Buffer.from(await res.arrayBuffer())).digest("base64")
  const cors = res.headers.get("access-control-allow-origin")
  const ok = actual === integrity && cors === "*"
  if (!ok) bad++
  console.log(`${ok ? "OK  " : "FAIL"}  ${url}\n      expected ${integrity}\n      actual   ${actual}${cors === "*" ? "" : `\n      Access-Control-Allow-Origin: ${cors} (integrity needs CORS)`}`)
}
process.exit(bad ? 1 : 0)
