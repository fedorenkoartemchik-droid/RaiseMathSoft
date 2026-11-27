// The session cookie. The "__Host-" prefix makes browsers insist on Secure, Path=/ and no Domain, so no other site or
// subdomain can plant or overwrite it. HttpOnly keeps it away from page scripts; SameSite=Strict keeps it off
// requests that other sites start.
export const SESSION_COOKIE = "__Host-rm_session"
const ATTRS = "Path=/; HttpOnly; Secure; SameSite=Strict"

/** A cookie's value from the Cookie header, or null. */
export function readCookie(req: Request, name: string): string | null {
  for (const part of (req.headers.get("Cookie") ?? "").split(";")) {
    const i = part.indexOf("=")
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim() || null
  }
  return null
}

export const sessionCookie = (token: string, maxAgeSeconds: number) => `${SESSION_COOKIE}=${token}; Max-Age=${maxAgeSeconds}; ${ATTRS}`
export const clearedSessionCookie = () => `${SESSION_COOKIE}=; Max-Age=0; ${ATTRS}`
