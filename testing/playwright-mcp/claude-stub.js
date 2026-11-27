// Playwright MCP init script for testing the single-file edition of RaiseMath (npm run build:single) in an ordinary
// browser. Inside Claude, the page gets `window.claude.use("sample" | "downloads")` from Claude's artifact viewer; an
// ordinary browser has neither, so Bob would be switched off. This file stands in for them, for testing only.
//
// It is NOT Claude. Bob's answers are canned: the answer to a typed question is built from what Bob's own
// `get_startup` tool returns, so a test can check that the numbers Bob quotes match the page. That tests the page's
// wiring (tools, downloads, error handling), not the quality of Claude's answers. A banner on the page says so.
//
// Use:  npx @playwright/mcp@0.0.83 --init-script /absolute/path/to/testing/playwright-mcp/claude-stub.js
// Only acts on localhost / 127.0.0.1, so other sites the test browser opens are left alone.
(() => {
  if (window.claude || !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return

  const showBanner = () => {
    if (document.getElementById("rm-claude-stub")) return
    const el = document.createElement("div")
    el.id = "rm-claude-stub"
    el.setAttribute("role", "note")
    el.textContent = "Claude stub active: Bob's answers are canned (testing only)"
    el.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:2147483647;background:#1d211d;color:#fff;font:600 12px/1.4 system-ui,sans-serif;padding:6px 10px;border-radius:999px;opacity:.85;pointer-events:none"
    document.body.appendChild(el)
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showBanner)
  else showBanner()

  const lastUserText = input => String(typeof input === "string" ? input : (input.filter(t => t.role === "user").at(-1)?.content ?? ""))

  // sample(input, options) → {text, truncated}, the same call shape as Claude's
  async function sample(input, opts = {}) {
    if (opts.signal?.aborted) throw { code: "cancelled", message: "The call was cancelled." }
    const startup = (opts.tools || []).find(t => t.name === "get_startup")
    let text
    if (startup) {
      const s = await startup.execute({}, { signal: new AbortController().signal })
      const base = s?.forecast?.base ?? {}
      text = `[Claude stub] ${s?.name}: in the base case the cash lasts ${base.cashLastsMonths} months; break-even: ${base.breakEvenMonth}. ` +
        "(Canned answer built from Bob's get_startup tool, not from Claude.)"
    } else {
      text = `[Claude stub] Canned answer to: ${lastUserText(input).slice(0, 80)}`
    }
    opts.onText?.({ text, delta: text })
    return { text, truncated: false, modelTierApplied: "default" }
  }
  // sample.json(input, options) → a parsed value: canned for the two places the app asks for JSON
  sample.json = async input => {
    const prompt = lastUserText(input)
    if (/pitch-deck slide/i.test(prompt)) {
      return { headline: "[Claude stub] The plan, in plain words", bullets: ["Stub bullet one", "Stub bullet two", "Stub bullet three", "Stub bullet four"] }
    }
    if (/fill a fundraising model/i.test(prompt)) {
      return { company: "Stub Co", currency: "EUR", notes: "Canned extraction from the Claude stub, not from Claude.",
        found: [{ key: "mrr", value: 1234, where: "p.1", quote: "stub extraction", confidence: "low" }] }
    }
    return {}
  }
  sample.limits = async () => ({
    maxPromptBytes: 262144, tools: { maxCount: 10 },
    images: { maxCount: 8, maxInputBytes: 20_000_000, mediaTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"] },
  })

  // downloads.save({filename, data}) → {status}; records the save and hands the file to the browser, so Playwright
  // MCP reports and keeps the download
  const saves = (window.__rmStubSaves = [])
  const downloads = Object.freeze({
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data])
      saves.push({ filename, bytes: blob.size })
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob); a.download = filename
      document.body.appendChild(a); a.click(); a.remove()
      return { status: "saved" }
    },
  })

  const capabilities = { sample: Object.freeze(sample), downloads }
  // like Claude's viewer: only `use`, resolving later (never synchronously), null for anything not offered
  window.claude = Object.freeze({ use: name => new Promise(resolve => setTimeout(() => resolve(capabilities[name] ?? null), 0)) })
})()
