// Security headers for every /api response. Cloudflare Pages applies dist/_headers (src/security/headers.ts) only to
// static files, not to Functions, so the API sets its own. JSON never needs to run or render anything, so the policy
// is the lockdown one GitHub's API uses: nothing may load, and nothing may frame it.
export const API_SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Cross-Origin-Resource-Policy": "same-origin",
}
