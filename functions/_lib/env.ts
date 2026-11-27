// Bindings and variables Cloudflare gives the Pages Functions (wrangler.toml [vars] plus dashboard secrets).
export interface Env {
  ANTHROPIC_API_KEY: string          // secret
  ANTHROPIC_MODEL?: string           // default in _services/claude.ts
  SUPABASE_URL: string
  SUPABASE_ANON_KEY: string
  SUPABASE_SERVICE_ROLE_KEY: string  // secret: deletes accounts, reads plans, applies billing webhooks
  SESSION_SECRET: string             // secret, 32+ random characters: signs the 7-day session tokens
  AI_DAILY_LIMIT?: string            // AI calls per paying user per day, default 40
  AI_FREE_DAILY_LIMIT?: string       // AI calls per free user per day, default 10
  AI_NETWORK_DAILY_LIMIT?: string    // AI calls per network (IP address, or IPv6 /64) per day, default 200
  AI_GLOBAL_DAILY_LIMIT?: string     // AI calls per day for everyone together, default 2000
  DB: D1Database                     // D1: rate-limit counters and revoked sessions (d1/migrations)

  // Payments (Polar, merchant of record). See docs/PAYMENTS.md.
  POLAR_SERVER?: string              // "sandbox" (default: test mode, no real money) or "production"
  POLAR_ACCESS_TOKEN?: string        // secret: an organization access token with checkouts:write and customer_sessions:write
  POLAR_WEBHOOK_SECRET?: string      // secret: the webhook endpoint's signing secret, exactly as Polar shows it
  POLAR_PRODUCT_PRO_MONTH?: string   // Polar product ids
  POLAR_PRODUCT_PRO_YEAR?: string
  POLAR_PRODUCT_COHORT?: string
  COHORT_SEATS?: string              // founder seats in one cohort pack, default 20
  COHORT_MONTHS?: string             // how long a cohort pack lasts, default 6
}
