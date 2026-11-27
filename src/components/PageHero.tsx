// The one hero every inner page uses (the tool, Learn, the data desk): a dark night band with a soft blue and mint glow,
// a mono kicker, a bold headline, one line under it, buttons, and an optional picture on the right.
// `overlap` leaves room at the bottom so the page's first card can ride up over the band.
export function PageHero({ kicker, title, sub, children, aside, overlap = false, id }: {
  kicker: string; title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode; overlap?: boolean; id?: string
}) {
  return (
    <section id={id} className="relative overflow-hidden bg-night text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_85%_20%,hsl(var(--brand-blue)/.45)_0%,transparent_70%),radial-gradient(30%_50%_at_65%_100%,hsl(var(--brand-mint)/.18)_0%,transparent_70%)]" />
      <div className={`gutter relative grid items-center gap-10 pt-28 md:pt-32 ${aside ? "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" : ""} ${overlap ? "pb-32 md:pb-36" : "pb-14 md:pb-20"}`}>
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-white/60"><span className="size-1.5 rounded-full bg-brand-mint" />{kicker}</span>
          <h1 className="mt-4 max-w-[16ch] text-balance text-[clamp(40px,5.4vw,72px)] font-bold leading-[1] tracking-[-0.05em]">{title}</h1>
          {sub && <p className="mt-5 max-w-[46ch] text-[clamp(16px,1.5vw,19px)] leading-relaxed text-white/70">{sub}</p>}
          {children && <div className="mt-7 flex flex-wrap items-center gap-3">{children}</div>}
        </div>
        {aside && <div className="relative text-foreground">{aside}</div>}
      </div>
    </section>
  )
}

export const heroCta = "rm-cta rounded-full bg-brand-blue px-6 py-3 text-[15px] font-semibold text-white shadow-[0_10px_30px_-12px_hsl(229_87%_50%/.8)]"
export const heroGhost = "rounded-full border border-white/25 px-6 py-3 text-[15px] font-semibold text-white no-underline transition-colors hover:bg-white/10"
