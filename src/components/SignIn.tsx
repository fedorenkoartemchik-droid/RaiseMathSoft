import { useEffect, useRef, useState } from "react"
import { useAuth, openSignIn } from "@/lib/auth"
import { BillingMenuItems } from "@/components/Upgrade"

export { openSignIn }

export function SignInDialog() {
  const { enabled, sendLink, notice } = useAuth()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [agree, setAgree] = useState(false)
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle")
  const [err, setErr] = useState("")
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const on = () => { setOpen(true); setState("idle"); setErr("") }; window.addEventListener("rm:signin", on); return () => window.removeEventListener("rm:signin", on) }, [])
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid || !agree) return
    setState("sending"); setErr("")
    const r = await sendLink(email)
    if (r) { setErr(r); setState("idle") } else setState("sent")
  }
  return (
    <dialog ref={ref} onClose={() => setOpen(false)} onClick={e => { if (e.target === ref.current) setOpen(false) }}
      className="w-[min(420px,calc(100vw-32px))] rounded-[22px] border border-line bg-card p-0 text-foreground shadow-[0_40px_100px_-30px_hsl(230_34%_11%/.5)] backdrop:bg-navy/30 backdrop:backdrop-blur-sm">
      <div className="grid gap-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-semibold tracking-[-0.03em]">{state === "sent" ? "Check your inbox" : "Sign in with your email"}</h2>
            <p className="mt-1 text-[14px] text-muted-foreground">{state === "sent" ? `We sent a sign-in link to ${email.trim()}. Open it on this device. It expires in an hour.` : "No password. We email you a link; click it and you're in for 7 days. Free."}</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-full px-2 text-[18px] text-muted-foreground hover:text-foreground">✕</button>
        </div>
        {notice && state !== "sent" && <p className="rounded-xl bg-warn-soft px-3 py-2 text-[13px] text-warn" role="status">{notice}</p>}
        {!enabled ? <p className="rounded-xl bg-warn-soft px-3 py-2 text-[13px] text-warn">Sign-in isn't set up on this copy of the site yet.</p>
        : state !== "sent" && (
          <form onSubmit={submit} className="grid gap-3">
            <label className="grid gap-1.5 text-[13px] font-medium">Email
              <input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com"
                className="min-h-[46px] rounded-xl border border-line bg-soft px-3.5 text-[16px] outline-none focus:border-brand-blue focus:bg-card" />
            </label>
            <label className="flex items-start gap-2.5 text-[13px] text-muted-foreground">
              <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-[hsl(229_87%_54%)]" />
              <span>I agree to the <a href="/terms.html" target="_blank" className="font-semibold text-brand-blue underline">terms</a> and the <a href="/privacy.html" target="_blank" className="font-semibold text-brand-blue underline">privacy policy</a>. We only use your email to sign you in.</span>
            </label>
            {err && <p className="text-[13px] text-bad" role="alert">{err}</p>}
            <button type="submit" disabled={!valid || !agree || state === "sending"} className="min-h-[46px] rounded-full bg-brand-blue text-[15px] font-semibold text-white disabled:opacity-50">{state === "sending" ? "Sending…" : "Email me a link"}</button>
          </form>
        )}
        {state === "sent" && <button type="button" onClick={() => setState("idle")} className="justify-self-start text-[13px] font-semibold text-brand-blue">Use a different email</button>}
      </div>
    </dialog>
  )
}

/** Nav control: "Sign in" when signed out, the email with a small menu when signed in. */
export function AccountButton() {
  const { enabled, ready, signedIn, email, expiresAt, signOut, deleteAccount } = useAuth()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [msg, setMsg] = useState("")
  if (!enabled || !ready) return null   // wait for the first session check, so the nav doesn't flicker
  if (!signedIn || !email) return <button type="button" onClick={openSignIn} className="rounded-full px-3 py-2 text-sm font-semibold text-foreground hover:bg-soft">Sign in</button>
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex max-w-[180px] items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm font-semibold">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sky text-[12px] text-brand-blue">{email[0].toUpperCase()}</span>
        <span className="hidden truncate sm:inline">{email}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 grid w-[260px] gap-1 rounded-2xl border border-line bg-card p-2 text-[14px] shadow-[0_20px_50px_-20px_hsl(230_34%_11%/.4)]">
          <div className="grid px-3 py-2 text-[12px] text-muted-foreground"><span className="truncate">{email}</span>{expiresAt && <span>Signed in until {new Date(expiresAt * 1000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>}</div>
          <BillingMenuItems onDone={() => setOpen(false)} />
          <button type="button" onClick={() => { setOpen(false); signOut() }} className="rounded-xl px-3 py-2 text-left hover:bg-soft">Sign out</button>
          {!confirm
            ? <button type="button" onClick={() => setConfirm(true)} className="rounded-xl px-3 py-2 text-left text-bad hover:bg-bad-soft">Delete my account</button>
            : <div className="grid gap-2 rounded-xl bg-bad-soft p-3 text-[13px] text-bad">
                <span>This deletes your account and every saved company. It can't be undone.</span>
                <span className="flex gap-2">
                  <button type="button" onClick={async () => { const e = await deleteAccount(); if (e) setMsg(e); else setOpen(false) }} className="rounded-full bg-bad px-3 py-1.5 font-semibold text-white">Delete for good</button>
                  <button type="button" onClick={() => setConfirm(false)} className="rounded-full bg-card px-3 py-1.5 font-semibold text-foreground">Keep it</button>
                </span>
                {msg && <span>{msg}</span>}
              </div>}
        </div>
      )}
    </div>
  )
}
