// Where the page is running. Inside Claude (published as an artifact) the page has `window.claude`, and uses Claude's
// own capabilities instead of this site's server: Bob asks Claude through `sample` (on the viewer's own Claude
// account, so no sign-in or session is involved) and files are saved through `downloads`, which asks the viewer to
// confirm. On the hosted site there is no window.claude: Bob goes through /api/ai with the session cookie, and files
// download normally. `npm run build:single` builds the one-file edition for Claude.

type ClaudeHost = { use?: (name: string) => Promise<unknown> }
const host = (): ClaudeHost | undefined =>
  typeof window === "undefined" ? undefined : (window as unknown as { claude?: ClaudeHost }).claude

/** True inside Claude's artifact viewer, where window.claude exists before any of the page's code runs. */
export const inClaude = () => typeof host()?.use === "function"

/** One of Claude's capabilities, or null outside Claude or when this view can't run it. Never rejects. */
export async function claudeCapability<T>(name: "sample" | "downloads"): Promise<T | null> {
  try {
    return ((await host()?.use?.(name)) as T | null | undefined) ?? null
  } catch {
    return null
  }
}

type Downloads = { save(request: { filename: string; data: Blob }): Promise<{ status: string }> }

/** Offers a generated file to save. Returns a short message for the page. */
export async function saveFile(filename: string, data: BlobPart, type = "application/octet-stream"): Promise<string> {
  const blob = new Blob([data], { type })
  if (inClaude()) {
    const downloads = await claudeCapability<Downloads>("downloads")
    if (!downloads) return "Saving files isn't available in this view."
    try {
      await downloads.save({ filename, data: blob })
      return `Saved ${filename}.`
    } catch (e) {
      return (e as { code?: string })?.code === "declined" ? "Not saved." : "Couldn't save the file here."
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return `Downloaded ${filename}.`
}
