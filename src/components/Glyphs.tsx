// Small product drawings, in the one palette: royal blue, light blue, mint, and white or ink lines.
// Used on the home's product cards and on the Learn class cards so every card shows something, not just words.
type Kind = "forecast" | "round" | "public" | "pitch" | "raise" | "hire" | "valuation" | "unit" | "growth" | "funds" | "scenarios"

const B = "hsl(var(--brand-blue))", L = "hsl(var(--brand-violet))", M = "hsl(var(--brand-mint))"

export function Glyph({ kind, dark = false, className = "" }: { kind: Kind; dark?: boolean; className?: string }) {
  const line = dark ? "hsl(0 0% 100% / .14)" : "hsl(var(--line))"
  const paper = dark ? "hsl(0 0% 100% / .06)" : "hsl(var(--soft))"
  const ink = dark ? "hsl(0 0% 100% / .5)" : "hsl(var(--muted-foreground) / .5)"
  const grid = [16, 32, 48].map(y => <line key={y} x1="0" x2="160" y1={y} y2={y} stroke={line} strokeDasharray="2 4" />)
  const body = (() => {
    switch (kind) {
      case "forecast": case "hire": return <>{grid}
        <path d="M0 10 L30 14 L60 22 L90 32 L120 46 L140 58 L140 64 L0 64 Z" fill={B} opacity=".18" />
        <path d="M0 10 L30 14 L60 22 L90 32 L120 46 L140 58" fill="none" stroke={B} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="140" cy="58" r="4" fill={M} /></>
      case "growth": return <>{grid}
        <path d="M0 58 L30 54 L60 46 L90 34 L120 20 L150 6 L150 64 L0 64 Z" fill={M} opacity=".22" />
        <path d="M0 58 L30 54 L60 46 L90 34 L120 20 L150 6" fill="none" stroke={M} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>
      case "scenarios": return <>{grid}
        <path d="M0 34 L150 8" stroke={M} strokeWidth="3" strokeLinecap="round" />
        <path d="M0 34 L150 30" stroke={B} strokeWidth="3" strokeLinecap="round" />
        <path d="M0 34 L150 58" stroke={L} strokeWidth="3" strokeLinecap="round" /></>
      case "raise": return <>{grid}
        {[0, 1, 2, 3].map(i => <rect key={i} x={8 + i * 30} y={14 + i * 11} width="22" height={50 - i * 11} rx="5" fill={B} opacity={1 - i * .18} />)}
        <rect x="128" y="4" width="22" height="60" rx="5" fill={M} />
        <path d="M139 26 L139 12 M133 18 L139 12 L145 18" stroke="white" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>
      case "round": return <>
        <circle cx="40" cy="32" r="24" fill="none" stroke={line} strokeWidth="12" />
        <circle cx="40" cy="32" r="24" fill="none" stroke={B} strokeWidth="12" strokeDasharray="113 151" transform="rotate(-90 40 32)" />
        <circle cx="40" cy="32" r="24" fill="none" stroke={M} strokeWidth="12" strokeDasharray="24 151" strokeDashoffset="-113" transform="rotate(-90 40 32)" />
        <rect x="84" y="14" width="64" height="8" rx="4" fill={B} /><rect x="84" y="28" width="40" height="8" rx="4" fill={M} /><rect x="84" y="42" width="52" height="8" rx="4" fill={paper} stroke={line} /></>
      case "valuation": return <>
        {[0, 1, 2, 3].map(i => <rect key={i} x={10 + i * 38} y={52 - i * 14} width="28" height={12 + i * 14} rx="5" fill={i === 3 ? B : L} opacity={i === 3 ? 1 : .35 + i * .15} />)}
        <path d="M14 46 L52 34 L90 20 L128 6" fill="none" stroke={M} strokeWidth="2.5" strokeDasharray="4 4" /></>
      case "public": return <>
        <rect x="20" y="40" width="120" height="16" rx="5" fill={B} /><rect x="20" y="22" width="76" height="16" rx="5" fill={L} /><rect x="20" y="4" width="44" height="16" rx="5" fill={M} />
        <text x="104" y="34" fontSize="11" fontFamily="ui-monospace,monospace" fill={ink}>+ENISA</text></>
      case "funds": return <>
        <rect x="6" y="22" width="148" height="20" rx="6" fill={paper} stroke={line} />
        <rect x="6" y="22" width="70" height="20" rx="6" fill={B} /><rect x="80" y="22" width="40" height="20" rx="4" fill={L} /><rect x="124" y="22" width="30" height="20" rx="6" fill={M} /></>
      case "unit": return <>
        <rect x="30" y="34" width="30" height="28" rx="5" fill={L} /><rect x="96" y="4" width="30" height="58" rx="5" fill={M} />
        <text x="30" y="28" fontSize="10" fontFamily="ui-monospace,monospace" fill={ink}>CAC</text><text x="70" y="14" fontSize="10" fontFamily="ui-monospace,monospace" fill={ink}>LTV</text></>
      case "pitch": return <>
        <rect x="40" y="2" width="80" height="60" rx="6" fill={dark ? "hsl(0 0% 100% / .92)" : "white"} stroke={line} />
        <rect x="50" y="12" width="40" height="5" rx="2.5" fill={B} />
        {[24, 32, 40].map(y => <rect key={y} x="50" y={y} width={y === 32 ? 44 : 60} height="3.5" rx="1.75" fill="hsl(var(--muted-foreground) / .35)" />)}
        <path d="M50 56 L62 52 L74 53 L86 47 L98 45 L110 48" fill="none" stroke={B} strokeWidth="2" /></>
    }
  })()
  return <svg viewBox="0 0 160 64" className={className} aria-hidden="true">{body}</svg>
}

export const LESSON_GLYPH: Record<number, Kind> = { 1: "raise", 2: "hire", 3: "valuation", 4: "round", 5: "unit", 6: "growth", 7: "funds", 8: "scenarios", 9: "public" }
