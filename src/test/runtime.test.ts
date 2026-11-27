import { afterEach, describe, expect, it, vi } from "vitest"
import { claudeCapability, inClaude, saveFile } from "@/lib/runtime"

afterEach(() => { vi.unstubAllGlobals() })

/** A page inside Claude: window.claude.use resolves the given capabilities, null for anything else. */
function insideClaude(caps: Record<string, unknown>) {
  const use = vi.fn(async (name: string) => caps[name] ?? null)
  vi.stubGlobal("window", { claude: { use } })
  return use
}

describe("runtime: inside Claude or on the hosted site", () => {
  it("outside Claude there is no window.claude: capabilities are null and nothing throws", async () => {
    expect(inClaude()).toBe(false)
    expect(await claudeCapability("sample")).toBeNull()
    vi.stubGlobal("window", {})
    expect(inClaude()).toBe(false)
    expect(await claudeCapability("downloads")).toBeNull()
  })
  it("inside Claude it resolves Claude's own capability, and null for one this view can't run", async () => {
    const sample = Object.assign(async () => ({ text: "hi", truncated: false }), { json: async () => ({}), limits: async () => ({}) })
    insideClaude({ sample })
    expect(inClaude()).toBe(true)
    expect(await claudeCapability("sample")).toBe(sample)
    expect(await claudeCapability("downloads")).toBeNull()
  })
  it("a capability lookup that fails resolves null instead of breaking the page", async () => {
    vi.stubGlobal("window", { claude: { use: async () => { throw new Error("viewer gone") } } })
    expect(await claudeCapability("sample")).toBeNull()
  })
  it("inside Claude, files are offered through Claude's downloads (the viewer confirms)", async () => {
    const save = vi.fn(async () => ({ status: "saved" }))
    insideClaude({ downloads: { save } })
    expect(await saveFile("acme-cash-flow.xlsx", new Uint8Array([80, 75]), "application/vnd.ms-excel")).toBe("Saved acme-cash-flow.xlsx.")
    const [{ filename, data }] = save.mock.calls[0] as unknown as [{ filename: string; data: Blob }]
    expect(filename).toBe("acme-cash-flow.xlsx")
    expect(data).toBeInstanceOf(Blob)
    expect(data.size).toBe(2)
  })
  it("inside Claude, a declined save or a view without downloads says so rather than failing silently", async () => {
    insideClaude({ downloads: { save: async () => { throw { code: "declined", message: "no" } } } })
    expect(await saveFile("a.xlsx", "x")).toBe("Not saved.")
    insideClaude({})
    expect(await saveFile("a.xlsx", "x")).toBe("Saving files isn't available in this view.")
  })
})
