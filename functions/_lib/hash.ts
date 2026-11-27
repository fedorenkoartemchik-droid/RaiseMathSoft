/** A short one-way SHA-256 hash (24 hex characters), for storing ids and addresses without storing them in the clear. */
export async function hashed(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join("")
}
