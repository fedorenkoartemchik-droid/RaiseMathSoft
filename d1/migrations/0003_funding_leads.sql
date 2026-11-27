-- Founders who asked, from the Public money planner, to be put in touch with a firm that prepares ENISA and Neotec
-- applications (functions/_services/leads.ts). Personal data: name, email, company. Stored only with the founder's
-- consent (consent_at, consent_version) and deleted after 12 months (expires_at), or sooner on request.
-- Nothing here is shared with a firm until the founder has agreed, by email, to that named firm (status 'introduced').
-- How to read, update and delete rows: docs/LEADS.md.
CREATE TABLE IF NOT EXISTS funding_leads (
  id              TEXT PRIMARY KEY,           -- random UUID
  created_at      INTEGER NOT NULL,           -- unix seconds
  expires_at      INTEGER NOT NULL,           -- unix seconds; the row is deleted after this
  name            TEXT NOT NULL,
  email           TEXT NOT NULL,              -- lower-cased
  company         TEXT NOT NULL,
  lang            TEXT NOT NULL,              -- "en" or "es": the language to write back in
  inputs          TEXT NOT NULL,              -- JSON: the planner inputs the founder sent
  line            TEXT NOT NULL,              -- ENISA line the planner picked
  enisa           INTEGER NOT NULL,           -- euros, worked out on the server from the inputs
  neotec          INTEGER NOT NULL,           -- euros, same
  consent_at      INTEGER NOT NULL,           -- unix seconds when the consent box was ticked and sent
  consent_version TEXT NOT NULL,              -- which wording they agreed to (src/lib/lead-consent.ts)
  status          TEXT NOT NULL DEFAULT 'new',-- new | contacted | introduced | approved | declined | closed
  partner         TEXT,                       -- the firm they agreed to be introduced to
  notes           TEXT
);
CREATE INDEX IF NOT EXISTS funding_leads_created ON funding_leads (created_at);
CREATE INDEX IF NOT EXISTS funding_leads_email ON funding_leads (email);
CREATE INDEX IF NOT EXISTS funding_leads_expires ON funding_leads (expires_at);
