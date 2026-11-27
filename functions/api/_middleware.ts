// Middleware: runs before every /api/* route, including any added later, in this order:
//  1. security headers on every response  (functions/_controllers/security.ts)
//  2. per-network rate limit              (functions/_controllers/network-limit.ts)
//  3. cross-site request guard            (functions/_controllers/auth.ts)
//  4. sign-in check, default deny         (functions/_controllers/auth.ts; public routes are listed there)
// Routing only: the controllers do the work.
import { securityHeaders } from "../_controllers/security"
import { networkLimit } from "../_controllers/network-limit"
import { authenticate, sameOrigin } from "../_controllers/auth"

export const onRequest = [securityHeaders, networkLimit, sameOrigin, authenticate]
