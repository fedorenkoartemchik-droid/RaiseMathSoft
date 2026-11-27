// Service: the app's own session tokens. A session is a JWT (HS256, signed with SESSION_SECRET) that expires exactly
// 7 days after sign-in. Its signature and expiry are checked locally on every request, with no call to Supabase.
// Signing out or deleting an account ends a session early through a short revocation list in D1.
import { SignJWT, jwtVerify } from "jose"
import { hashed } from "../_lib/hash"
import type { Session, SessionUser } from "../_lib/types"

export const SESSION_SECONDS = 7 * 24 * 60 * 60
const ISSUER = "raise-maths"
const AUDIENCE = "raise-maths-api"
const MIN_SECRET_LENGTH = 32

/** The signing key, or null when SESSION_SECRET is missing or too short to be safe. Callers must then fail closed. */
export function sessionKey(secret: string | undefined): Uint8Array | null {
  return secret && secret.length >= MIN_SECRET_LENGTH ? new TextEncoder().encode(secret) : null
}

/** A new session token for a user. Carries only the user id: no email or other personal data. */
export async function issueSession(user: SessionUser, key: Uint8Array, now = Date.now()): Promise<{ token: string; session: Session }> {
  const iat = Math.floor(now / 1000), exp = iat + SESSION_SECONDS, jti = crypto.randomUUID()
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id).setIssuer(ISSUER).setAudience(AUDIENCE)
    .setIssuedAt(iat).setExpirationTime(exp).setJti(jti)
    .sign(key)
  return { token, session: { user, jti, issuedAt: iat, expiresAt: exp } }
}

/**
 * The session a token proves, or null if it is malformed, forged, expired, too old, or meant for another issuer or
 * audience. Only HS256 is accepted, so a token can't pick its own algorithm ("none" included). Doesn't check revocation.
 */
export async function verifySession(token: string, key: Uint8Array, now = Date.now()): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"], typ: "JWT", issuer: ISSUER, audience: AUDIENCE,
      currentDate: new Date(now), maxTokenAge: SESSION_SECONDS, requiredClaims: ["sub", "jti", "iat", "exp"],
    })
    return { user: { id: String(payload.sub) }, jti: String(payload.jti), issuedAt: Number(payload.iat), expiresAt: Number(payload.exp) }
  } catch {
    return null
  }
}

const jtiKey = (jti: string) => `jti:${jti}`
const userKey = async (userId: string) => `sub:${await hashed(userId)}`
const remember = (db: D1Database, key: string, expiresAt: number) =>
  db.prepare("INSERT INTO revoked_sessions (key, expires_at) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET expires_at = max(expires_at, excluded.expires_at)").bind(key, expiresAt)
const forgetExpired = (db: D1Database, now: number) =>
  db.prepare("DELETE FROM revoked_sessions WHERE expires_at <= ?1").bind(Math.floor(now / 1000))

/** True when this session was signed out, or its user deleted. Throws if D1 can't be reached (callers fail closed). */
export async function isRevoked(db: D1Database, s: Session, now = Date.now()): Promise<boolean> {
  const row = await db.prepare("SELECT 1 AS revoked FROM revoked_sessions WHERE key IN (?1, ?2) AND expires_at > ?3 LIMIT 1")
    .bind(jtiKey(s.jti), await userKey(s.user.id), Math.floor(now / 1000)).first()
  return row != null
}

/** Ends one session (sign-out). Remembered only until the token would have expired anyway. */
export async function revokeSession(db: D1Database, s: Session, now = Date.now()): Promise<void> {
  await db.batch([remember(db, jtiKey(s.jti), s.expiresAt), forgetExpired(db, now)])
}

/**
 * Ends every session of a deleted user: any token issued up to now has expired within SESSION_SECONDS. Only for
 * deleted accounts: the user id itself is blocked for that week, and Supabase never reuses a deleted user's id.
 */
export async function revokeUser(db: D1Database, userId: string, now = Date.now()): Promise<void> {
  await db.batch([remember(db, await userKey(userId), Math.floor(now / 1000) + SESSION_SECONDS), forgetExpired(db, now)])
}
