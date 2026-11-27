// HTTP helpers for the controllers. Nothing here knows about Supabase, Claude or the database.

/** A JSON response that is never cached. */
export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } })

/** The bearer token on a request, or "" when there is none. */
export function bearerToken(req: Request): string {
  const auth = req.headers.get("Authorization") || ""
  return auth.startsWith("Bearer ") ? auth.slice(7) : ""
}

/**
 * The network an address belongs to, for rate limits: an IPv4 address as is, an IPv6 address as its /64 (one home or
 * phone usually holds a whole /64, so limiting single IPv6 addresses would limit nothing).
 */
export function networkOf(ip: string): string {
  ip = ip.trim().toLowerCase()
  if (!ip) return "unknown"
  if (!ip.includes(":")) return ip
  if (ip.includes(".")) return ip.slice(ip.lastIndexOf(":") + 1)   // IPv4-mapped IPv6, e.g. ::ffff:203.0.113.7
  const [head, tail] = ip.split("::")
  const h = head ? head.split(":") : [], t = tail ? tail.split(":") : []
  const groups = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t]
  return `${groups.slice(0, 4).map(g => g.replace(/^0+(?=.)/, "")).join(":")}::/64`
}

/** The client's network. Cloudflare sets CF-Connecting-IP; X-Forwarded-For is ignored because clients can forge it. */
export const clientNetwork = (req: Request) => networkOf(req.headers.get("CF-Connecting-IP") ?? "")

/** "45 seconds", "3 minutes", "2 hours". */
export function waitText(seconds: number): string {
  const [n, unit] = seconds < 90 ? [seconds, "second"] : seconds < 90 * 60 ? [Math.ceil(seconds / 60), "minute"] : [Math.ceil(seconds / 3600), "hour"]
  return `${n} ${unit}${n === 1 ? "" : "s"}`
}

/** 429 with Retry-After, for a rate limit that is full. */
export const tooManyRequests = (message: string, retryAfter: number) =>
  json({ error: message, retryAfter }, 429, { "Retry-After": String(retryAfter) })

/** 503 with Retry-After when the rate-limit counters can't be reached: the API fails closed rather than run unmetered. */
export const limitsUnavailable = (retryAfter: number) =>
  json({ error: "This is busy right now. Try again in a moment.", retryAfter }, 503, { "Retry-After": String(retryAfter) })
