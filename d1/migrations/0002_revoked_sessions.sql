-- Sessions that ended before their token expired (functions/_services/session.ts).
-- Session tokens are JWTs checked without a database lookup for their signature and expiry; this table is the one
-- lookup that lets signing out, or deleting an account, end a session early.
CREATE TABLE IF NOT EXISTS revoked_sessions (
  key        TEXT PRIMARY KEY,   -- "jti:<token id>" for one signed-out session, "sub:<hashed user id>" for a deleted user
  expires_at INTEGER NOT NULL    -- unix seconds; after this the token has expired anyway, so the row is deleted
);
CREATE INDEX IF NOT EXISTS revoked_sessions_expires ON revoked_sessions (expires_at);
