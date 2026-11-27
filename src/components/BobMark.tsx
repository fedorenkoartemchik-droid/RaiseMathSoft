// Bob, the Raise Maths agent: a rounded blue-to-light-blue square with two eyes, a smile and a mint "online" dot.
let n = 0
export function BobMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  const id = `bobg${n++}`
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="hsl(229 87% 58%)" /><stop offset="1" stopColor="hsl(226 95% 70%)" /></linearGradient></defs>
      <rect x="2" y="2" width="36" height="36" rx="13" fill={`url(#${id})`} />
      <rect x="11" y="15" width="5" height="8" rx="2.5" fill="#fff" /><rect x="24" y="15" width="5" height="8" rx="2.5" fill="#fff" />
      <path d="M14 28 q6 4 12 0" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <circle cx="33" cy="7" r="4" fill="hsl(140 59% 62%)" stroke="#fff" strokeWidth="2" />
    </svg>
  )
}

/** Bob's one hint for a screen. Renders nothing when there's nothing worth saying. */
export function BobHint({ text, cta, onCta }: { text: string | null; cta?: string; onCta?: () => void }) {
  if (!text) return null
  return (
    <div className="grid grid-cols-[22px_minmax(0,1fr)] items-start gap-3 rounded-2xl border border-line bg-card px-4 py-3">
      <BobMark size={22} />
      <p className="text-[14px] leading-snug"><b className="font-semibold">Bob: </b>{text}{cta && onCta && <> <button type="button" onClick={onCta} className="whitespace-nowrap font-semibold text-brand-blue">{cta} →</button></>}</p>
    </div>
  )
}
