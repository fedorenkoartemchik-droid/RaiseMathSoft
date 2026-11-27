// Sign-in, in two parts:
//  1. Supabase emails a sign-in link (no passwords) and keeps its own session, used for saved companies.
//  2. Right after that sign-in, the app exchanges it once for its own session: an HttpOnly cookie holding a JWT that
//     expires in 7 days. Every /api call needs it. When it ends, the user signs in again with a new link; it is never
//     renewed silently.
// The app checks the session again when it is due to expire, when the tab comes back into view, and whenever an API
// call answers 401, so the page never shows someone as signed in after the server has stopped accepting them.
// Without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY the site still works as a demo; sign-in is hidden.
// supabase-js (~210 KB) is loaded only when it's needed: the visitor has a Supabase session on this browser, is coming
// back from a sign-in link, or opens the sign-in dialog. First-time visitors never download it.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import type { Session, SupabaseClient } from "@supabase/supabase-js"
import { deleteAccount as deleteAccountRequest, endSession, sessionStatus, startSession, type AppSession } from "@/lib/api"

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const enabled = !!(url && anon)

let clientPromise: Promise<SupabaseClient> | null = null
/** The Supabase client, loading supabase-js on first use. null when sign-in isn't configured. */
export function loadSupabase(): Promise<SupabaseClient> | null {
  if (!enabled) return null
  return (clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url!, anon!, { auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true } })))
}

/** True when this page load needs Supabase straight away: a stored session, or the return from a sign-in link. */
export function needsSupabaseNow(loc: Pick<Location, "search" | "hash"> = window.location, store: Pick<Storage, "length" | "key"> | null = safeStorage()): boolean {
  const q = new URLSearchParams(loc.search)
  if (q.has("code") || q.has("error_description") || /(access_token|error_description)=/.test(loc.hash)) return true
  if (!store) return false
  for (let i = 0; i < store.length; i++) if (/^sb-.+-auth-token$/.test(store.key(i) ?? "")) return true
  return false
}
function safeStorage(): Storage | null { try { return window.localStorage } catch { return null } }

/** Open the sign-in dialog from anywhere (a button inside Bob, the deck importer, the nav, an ended session). */
export const openSignIn = () => window.dispatchEvent(new Event("rm:signin"))

const ENDED = "Your session has ended (sessions last 7 days). Sign in again to use Bob and keep saving."

export type AppSessionResult =
  | { kind: "ok"; app: AppSession }   // the session cookie is valid (or a new one was just set)
  | { kind: "ended" }                 // no session, and this sign-in is too old to start one: sign in again
  | { kind: "none" }                  // no session, and one couldn't be started right now: try again later
  | { kind: "unknown" }               // couldn't ask (offline, rate-limited, server error): change nothing

/**
 * The app session for a Supabase sign-in: the current one while its cookie is valid, else a new one if the sign-in is
 * fresh. Supabase's token is sent only to the exchange (POST), never to the other API routes.
 */
export async function appSessionFor(s: Session): Promise<AppSessionResult> {
  let current: Response
  try { current = await sessionStatus() } catch { return { kind: "unknown" } }
  if (current.ok) return { kind: "ok", app: (await current.json()) as AppSession }
  if (current.status !== 401) return { kind: "unknown" }
  try {
    const started = await startSession(s.access_token)
    if (started.ok) return { kind: "ok", app: (await started.json()) as AppSession }
    return started.status === 401 ? { kind: "ended" } : { kind: "none" }
  } catch {
    return { kind: "none" }
  }
}

type Auth = {
  enabled: boolean
  session: Session | null       // Supabase's session (saved companies)
  db: SupabaseClient | null     // the Supabase client once loaded (saved companies use it)
  signedIn: boolean             // the app's 7-day session is active: Bob and account actions work
  expiresAt: number | null      // unix seconds when the app session ends
  email: string | null
  ready: boolean                // the first check is done, so the page can show signed-in or signed-out without flicker
  notice: string | null         // why the user was signed out, shown in the sign-in dialog
  sendLink: (email: string) => Promise<string | null>   // null = sent, string = error to show
  signOut: () => Promise<void>
  deleteAccount: () => Promise<string | null>
  sessionLost: () => void       // call when an API answers 401: re-checks the session and signs out if it has ended
}
const Ctx = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [app, setApp] = useState<AppSession | null>(null)
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null)
  const [ready, setReady] = useState(!enabled)
  const [notice, setNotice] = useState<string | null>(null)
  const sessionRef = useRef<Session | null>(null)
  const recheck = useRef<() => void>(() => {})

  // load supabase-js now if this visit needs it, else when the sign-in dialog opens
  useEffect(() => {
    const load = () => { void loadSupabase()?.then(setSupabase) }
    if (!enabled) return
    if (needsSupabaseNow()) load(); else setReady(true)
    window.addEventListener("rm:signin", load)
    return () => window.removeEventListener("rm:signin", load)
  }, [])

  useEffect(() => {
    if (!supabase) return
    let alive = true
    let queue = Promise.resolve()   // one sync at a time, so a fresh sign-in starts one session, not two
    const sync = (s: Session | null) => (queue = queue.then(async () => {
      if (!alive) return
      sessionRef.current = s
      setSession(s)
      if (!s) { setApp(null); return }
      const r = await appSessionFor(s)
      if (!alive) return
      if (r.kind === "ok") setApp(r.app)
      else if (r.kind === "none") setApp(null)
      else if (r.kind === "ended") { setApp(null); setNotice(ENDED); await supabase.auth.signOut(); openSignIn() }
    }))
    recheck.current = () => { if (sessionRef.current) void sync(sessionRef.current) }
    supabase.auth.getSession().then(({ data }) => sync(data.session)).then(() => { if (alive) setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      // supabase-js asks callers not to await its own calls inside this callback, so sync runs on the next tick
      if (event === "SIGNED_IN") setTimeout(() => { setNotice(null); void sync(s) }, 0)
      else if (event === "SIGNED_OUT") { sessionRef.current = null; setSession(null); setApp(null) }
      else { sessionRef.current = s; setSession(s) }   // refreshed Supabase tokens keep saved companies working
    })
    // back in view: catches a session that ended while the tab was hidden, and retries an exchange that failed
    const onVisible = () => { if (document.visibilityState === "visible") recheck.current() }
    document.addEventListener("visibilitychange", onVisible)
    return () => { alive = false; data.subscription.unsubscribe(); document.removeEventListener("visibilitychange", onVisible) }
  }, [supabase])

  // check again the moment the session is due to expire, so an open tab signs out on time
  useEffect(() => {
    if (!app) return
    const t = window.setTimeout(() => recheck.current(), Math.max(0, app.expiresAt * 1000 - Date.now()) + 1000)
    return () => window.clearTimeout(t)
  }, [app])

  const value = useMemo<Auth>(() => ({
    enabled, session, db: supabase, signedIn: !!app, expiresAt: app?.expiresAt ?? null, ready, notice,
    email: session?.user.email ?? null,
    sessionLost: () => recheck.current(),
    sendLink: async (email: string) => {
      const client = await loadSupabase()
      if (!client) return "Sign-in isn't set up on this copy of the site."
      const { error } = await client.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin + window.location.pathname } })
      return error ? (error.status === 429 ? "Too many links sent. Wait a minute and try again." : error.message) : null
    },
    signOut: async () => {
      try { await endSession() } catch { /* the Supabase sign-out below still happens */ }
      setApp(null)
      await supabase?.auth.signOut()
    },
    deleteAccount: async () => {
      if (!supabase || !app) return "You're not signed in."
      let r: Response
      try { r = await deleteAccountRequest() } catch { return "Couldn't reach the server. Check your connection and try again." }
      if (r.status === 401) { recheck.current(); return "Your session has ended. Sign in again, then delete the account." }
      if (r.status === 429 || r.status === 503) return (await r.json().catch(() => null))?.error ?? "Too many attempts. Try again later."
      if (!r.ok) return "Couldn't delete the account. Try again, or email us."
      setApp(null)
      await supabase.auth.signOut()
      return null
    },
  }), [supabase, session, app, ready, notice])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const a = useContext(Ctx)
  if (!a) throw new Error("useAuth outside AuthProvider")
  return a
}
