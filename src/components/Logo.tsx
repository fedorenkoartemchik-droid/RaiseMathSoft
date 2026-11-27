// Raise Maths mark: the raise is the planet, the slice is what you sell, the moon is the next round.
// A dark disc with a violet wedge cut out of it, an open orbit ring, and a mint satellite at the ring's end.
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Raise Maths">
      {/* orbit: open ring, 285° of a circle */}
      <path d="M 32 5 A 27 27 0 1 0 55.4 18.5" fill="none" stroke="hsl(var(--ink))" strokeOpacity=".28" strokeWidth="2.4" strokeLinecap="round" />
      {/* the raise */}
      <circle cx="32" cy="32" r="17" fill="hsl(var(--ink))" />
      {/* the slice you sell: wedge from 12 o'clock to 2 o'clock */}
      <path d="M 32 32 L 32 15 A 17 17 0 0 1 46.72 23.5 Z" fill="hsl(var(--brand-violet))" />
      {/* the next round: the satellite */}
      <circle cx="55.4" cy="18.5" r="5.6" fill="hsl(var(--brand-mint))" />
    </svg>
  )
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-extrabold tracking-[-0.035em] text-[19px] leading-none">
        raise<span className="text-brand-violet">/</span>maths
      </span>
    </span>
  )
}
