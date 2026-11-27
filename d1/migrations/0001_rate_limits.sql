-- Request counters for the API rate limits (functions/_services/rateLimit.ts, policies in functions/_lib/limits.ts).
-- One row per rule, subject and time window. Subjects are SHA-256 hashes, never raw user ids or IP addresses.
-- Rows are deleted once their window has passed.
CREATE TABLE IF NOT EXISTS rate_limits (
  key        TEXT PRIMARY KEY,   -- "<rule>:<hashed subject>:<window start, unix seconds>"
  hits       INTEGER NOT NULL,
  expires_at INTEGER NOT NULL    -- unix seconds when the window ends
);
CREATE INDEX IF NOT EXISTS rate_limits_expires ON rate_limits (expires_at);
