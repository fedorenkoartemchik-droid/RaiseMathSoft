// Service: the two calls the server makes to Polar's API: start a checkout, and open the customer portal (where a
// customer changes card, switches plan, cancels or downloads invoices). Polar is the merchant of record.
import type { Env } from "../_lib/env"

export type PolarEnv = Pick<Env, "POLAR_SERVER" | "POLAR_ACCESS_TOKEN">

/** Sandbox unless POLAR_SERVER is exactly "production", so a missing setting can never take real money. */
export const polarApi = (env: PolarEnv) =>
  env.POLAR_SERVER === "production" ? "https://api.polar.sh/v1" : "https://sandbox-api.polar.sh/v1"

async function post(env: PolarEnv, path: string, body: unknown): Promise<Record<string, unknown> | null> {
  if (!env.POLAR_ACCESS_TOKEN) return null
  const r = await fetch(`${polarApi(env)}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.POLAR_ACCESS_TOKEN}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  })
  if (!r.ok) return null
  return (await r.json()) as Record<string, unknown>
}

/** A hosted checkout for one product, tied to our user id (Polar's external customer id) so the webhooks can find them. */
export async function createCheckout(env: PolarEnv, a: { productId: string; userId: string; successUrl: string; metadata: Record<string, string> }): Promise<string | null> {
  const out = await post(env, "/checkouts/", {
    products: [a.productId], external_customer_id: a.userId, success_url: a.successUrl, metadata: a.metadata,
  })
  return typeof out?.url === "string" ? out.url : null
}

/** A one-off link into Polar's customer portal for this user. null if they have never bought anything. */
export async function createPortal(env: PolarEnv, a: { userId: string; returnUrl: string }): Promise<string | null> {
  const out = await post(env, "/customer-sessions/", { external_customer_id: a.userId, return_url: a.returnUrl })
  return typeof out?.customer_portal_url === "string" ? out.customer_portal_url : null
}
