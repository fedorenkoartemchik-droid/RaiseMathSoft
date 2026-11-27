# Funding leads (Public money planner → ENISA / Neotec firms)

Under the planner's result there is a box: **"Want a specialist to check your application?"** A founder leaves a name,
email and company, ticks a consent box, and the request is stored. You then email them the name of a firm; their
details go to that firm **only after they say yes by email**.

## Turning it on
Off by default. To show the box on the live site, build with:

    VITE_FUNDING_LEADS=on

(Cloudflare Pages → Settings → Environment variables, then redeploy.) Turn it on once you have at least one firm to
introduce people to, and once `CONTACT_EMAIL` in `public/privacy.html` is a real address.

Apply the database table once:

    npx wrangler d1 migrations apply raise-maths --remote

## What is stored (table `funding_leads`, D1)
Name, email, company, language, the planner inputs, the ENISA loan and Neotec grant **worked out on the server** from
those inputs, when they consented and to which wording (`src/lib/lead-consent.ts`), plus `status`, `partner`, `notes`
for you. Rows are deleted 12 months after they arrive.

## Working the list

    # new requests
    npx wrangler d1 execute raise-maths --remote --command "SELECT created_at, name, email, company, lang, line, enisa, neotec FROM funding_leads WHERE status = 'new' ORDER BY created_at"

    # you emailed them
    npx wrangler d1 execute raise-maths --remote --command "UPDATE funding_leads SET status = 'contacted' WHERE email = 'ana@example.com'"

    # they said yes to a firm, by email: record which, then (and only then) pass their details on
    npx wrangler d1 execute raise-maths --remote --command "UPDATE funding_leads SET status = 'introduced', partner = 'Firm name' WHERE email = 'ana@example.com'"

    # outcome
    ... SET status = 'approved'   (or 'declined', 'closed')

    # someone asks to be deleted, or withdraws consent
    npx wrangler d1 execute raise-maths --remote --command "DELETE FROM funding_leads WHERE email = 'ana@example.com'"

Statuses: `new` → `contacted` → `introduced` → `approved` | `declined` | `closed`.

## Rules
- Never pass details to a firm without the founder's written yes to that firm. Keep their reply.
- Tell the firm which consent the founder gave; the firm becomes responsible for the data it receives.
- Never promise approval. ENISA and CDTI decide.
- The planner shows the same result whether or not a founder asks for an introduction.
- Deletion requests: delete the row and reply to confirm, within a month at most (GDPR Art. 12).

## Limits (functions/_lib/limits.ts)
5 requests a minute and 5 a day per network, 2 a day per email, 200 a day in total. A hidden field catches scripts.
