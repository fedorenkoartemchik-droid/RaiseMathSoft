# Payments (Polar, test mode first)

Raise Maths sells through **Polar**, a merchant of record: Polar is the legal seller, charges VAT/sales tax in each country, files it, handles refunds and chargebacks, and pays out the balance. We never touch card data.

## What's free and what's paid

| | Free | Pro (€19/month or €149/year) | Cohort (€490 for 20 founders, 6 months) |
|---|---|---|---|
| Your numbers, base-case forecast, round & cap table, 54 real cases | ✓ | ✓ | ✓ |
| Bob | 10 calls a day | 40 a day | 40 a day |
| Bear and bull scenarios | | ✓ | ✓ |
| Benchmarks (Spain SABI by sector, EU/US round medians) | | ✓ | ✓ |
| Excel workbook with live formulas | | ✓ | ✓ |
| Investor one-pager | | ✓ | ✓ |

Prices live in Polar; `src/components/Upgrade.tsx` (`PRICES`) shows the same numbers. Change both together. VAT is added at checkout where it applies.

## Where each gate is enforced

| Gate | Enforced by | Can a user skip it? |
|---|---|---|
| Spanish benchmarks (SABI rows) | Server: `GET /api/benchmarks` sends them only to Pro. The rows (`src/lib/spain-data.ts`) are not in the public JS bundle. | No |
| Excel workbook | Server: `POST /api/exports` rebuilds the model from the inputs and builds the sheets; the browser only adds styling. The builder (`src/lib/workbook.ts`) is not in the public bundle. | No |
| Investor one-pager | Server: same route, `kind: "onepager"`. `src/lib/onepager.ts` is not in the public bundle. | No |
| Bob's daily allowance | Server: `/api/ai` uses `AI_FREE_DAILY_LIMIT` or `AI_DAILY_LIMIT` by plan. | No |
| Bear/bull scenarios | Page only. The forecast engine runs in the browser, so someone editing the JavaScript could draw them. | Yes, with effort |
| EU/US round medians | Page only. They're public figures from Carta and PitchBook; the comparison is what's paid for. | Yes, with effort |

`npm run build` and a grep of `dist/assets` for a SABI number or a one-pager string must find nothing (checked when this was built).

The single-file demo (`npm run build:single`, the Claude artifact) has no server, so it unlocks everything and embeds the data. That's intentional; don't point paying customers at it.

## Database (Supabase)

`supabase/migrations/003_billing.sql`:

- `entitlements`: one row per subscriber (status, period end, Polar ids). Out-of-order webhooks can't overwrite a newer state (`source_modified_at`).
- `cohorts` and `cohort_members`: an accelerator buys seats; founders join with a 10-character code; joining is serialised so the last seat can't be taken twice.
- `billing_events`: every webhook, minus personal data (for the revenue dashboard).
- `attribution`: the user's first `utm_source`/`utm_medium`/`utm_campaign`/`ref`, stored once.
- `billing_plan(user)`: the one place that decides free or Pro (active, trialing or past due within 3 days of period end, or a live cohort seat).

Row-level security: a user can read their own entitlement and memberships, and a cohort owner can read their cohorts. Nobody can write from the browser, and the `billing_*` functions can only be called with the service-role key. `supabase/test/billing.test.ts` proves this on a real Postgres.

## Deploy, step by step (test mode)

1. **Supabase**: SQL editor → run `supabase/migrations/002_projects_limits.sql` if not done yet, then `003_billing.sql`. Both are safe to run twice.
2. **Polar sandbox**: sign up at https://sandbox.polar.sh. Sandbox takes test cards only, so no real money moves.
   - Products → create three:
     - **Raise Maths Pro (monthly)**: €19, recurring monthly.
     - **Raise Maths Pro (yearly)**: €149, recurring yearly.
     - **Raise Maths Cohort (20 founders, 6 months)**: €490, one-time.
   - Copy each product id.
   - Settings → Developers → New token. Scopes: `checkouts:write`, `customer_sessions:write`. Copy it.
   - Settings → Webhooks → Add endpoint.
     - URL: `https://<your-domain>/api/billing/webhook`
     - Format: Raw.
     - Events: `subscription.created`, `subscription.active`, `subscription.updated`, `subscription.canceled`, `subscription.uncanceled`, `subscription.revoked`, `order.paid`, `order.refunded`.
     - Copy the signing secret exactly as shown.
3. **Cloudflare Pages → Settings → Variables**:
   - Plain variables:
     - `POLAR_SERVER=sandbox`
     - `POLAR_PRODUCT_PRO_MONTH`, `POLAR_PRODUCT_PRO_YEAR`, `POLAR_PRODUCT_COHORT`: the three product ids.
     - Optional: `COHORT_SEATS` (default 20), `COHORT_MONTHS` (default 6), `AI_FREE_DAILY_LIMIT` (default 10).
   - Secrets:
     - `POLAR_ACCESS_TOKEN`
     - `POLAR_WEBHOOK_SECRET`
4. Redeploy, then test end to end:
   - Sign in → open Benchmarks: you should see the lock.
   - Plans → Monthly: pay with Polar's test card. You should return to `?checkout=done#tool` and Pro should unlock within a few seconds.
   - Account menu → "Billing and invoices" should open Polar's portal. Cancel there; the plan line should show "Pro until …".
   - Buy a cohort with a second account. Its join code shows in that account's menu. Redeem it with a third account.
   - Supabase → `billing_events` should list every webhook once.
5. **Going live** (only after the tax question is settled):
   - Create the same products in production Polar.
   - Swap the ids, the token and the webhook secret.
   - Set `POLAR_SERVER=production`. Anything other than exactly `production` stays in sandbox.

## Before taking real money

- Register the activity (alta in Hacienda; RETA as autónomo once it's regular income). Polar handles VAT on sales, not your income tax. Ask a gestor.
- Add Polar (merchant of record) and refunds to `public/terms.html` and `public/privacy.html` (Polar receives the buyer's email and payment details).
- Deleting an account is refused while a subscription is still renewing (it would keep charging). The user cancels in the portal first.

## Pricing: how it was set

Comparable tools' public prices, checked 15 Nov 2026:

| Tool | Entry price | Source |
|---|---|---|
| LivePlan | from $20/month | [Capterra](https://www.capterra.com/p/142049/LivePlan/pricing/) |
| Modeliks | from $19/month | [FitGap](https://us.fitgap.com/search/budgeting-and-forecasting-software/affordable) |
| Fathom (Fathom HQ) | $53–65/month per company; Gold $450/month for 25 companies | [G2](https://www.g2.com/products/fathom/pricing), [fathomhq.com](https://fathomhq.com/pricing) |
| Causal (now Lucanet) | $250/month Startup (legacy); now sales-only | [Capterra](https://www.capterra.com/p/217236/Causal/pricing/), [FrontDesk Review](https://frontdeskreview.com/software/fp-and-a-software/causal-lucanet/) |
| Finmark (BILL) | no public price | [softwares.com](https://www.softwares.com/software/finmark) |
| ProjectionHub | $119–197 one-time templates | [xpay.sh snapshot](https://www.xpay.sh/agent-ready-index/projectionhub/) |
| Platvix | no public price found | (search, 15 Nov 2026) |

**Founder price: €19/month (€149/year).** It sits with LivePlan and Modeliks, the self-serve tools a pre-seed founder actually buys, far below Fathom or Causal. Founders raise in bursts, so monthly is the default and the yearly plan saves 35%.

**Cohort price: €490 for 20 founders × 6 months.** That's about €4 per founder per month, 79% off retail. It's small enough for a programme manager to pay on a card without procurement. Seat-based portfolio pricing is how Fathom sells to firms (Gold: 25 companies for $450/month).

**Polar fees on a €19 EU sale:** 5% + 50¢ + 1.5% for non-US cards ≈ €1.65. [Polar plans](https://polar.sh/blog/introducing-polar-plans), [Polar fees](https://polar.sh/docs/fees).
