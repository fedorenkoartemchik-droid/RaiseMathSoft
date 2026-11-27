// Types shared across the layers.

/** The signed-in user, as the auth middleware hands it to controllers. */
export type SessionUser = { id: string }

/** A verified session token. Times are unix seconds. */
export type Session = { user: SessionUser; jti: string; issuedAt: number; expiresAt: number }

/** What middleware passes to controllers in context.data. `user` is set on every route that requires sign-in. */
export type RequestData = { user?: SessionUser; session?: Session }
