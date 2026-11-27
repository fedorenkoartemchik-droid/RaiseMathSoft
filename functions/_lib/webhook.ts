// Verifies a webhook signed with the Standard Webhooks scheme, which Polar uses: HMAC-SHA256 over
// "<webhook-id>.<webhook-timestamp>.<raw body>", sent as one or more space-separated "v1,<base64>" signatures.
// Polar's key is the secret string's own UTF-8 bytes (their docs base64-encode it before handing it to the Standard
// Webhooks library, which decodes it again), not a base64-decoded "whsec_" value.

/** How far a webhook's timestamp may be from now, in seconds, before it's treated as a replay. */
export const TOLERANCE_SECONDS = 5 * 60

export type WebhookCheck = { ok: true; id: string } | { ok: false; error: string }

const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)))

/** Constant-time comparison of two strings. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export async function sign(secret: string, id: string, timestamp: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
  return b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${timestamp}.${body}`)))
}

export async function verifyWebhook(secret: string | undefined, headers: Headers, body: string, now = Date.now()): Promise<WebhookCheck> {
  if (!secret) return { ok: false, error: "not configured" }
  const id = headers.get("webhook-id") ?? "", ts = headers.get("webhook-timestamp") ?? "", sigs = headers.get("webhook-signature") ?? ""
  if (!id || !/^\d{1,12}$/.test(ts) || !sigs) return { ok: false, error: "missing signature headers" }
  if (Math.abs(Math.floor(now / 1000) - Number(ts)) > TOLERANCE_SECONDS) return { ok: false, error: "timestamp out of range" }
  const expected = await sign(secret, id, ts, body)
  const match = sigs.split(" ").some(s => { const [v, sig] = s.split(","); return v === "v1" && !!sig && same(sig, expected) })
  return match ? { ok: true, id } : { ok: false, error: "bad signature" }
}
