// A neutral letter badge for a real company. We never show company logos: they're trademarks, and a logo can read as an endorsement.
import { initialOf } from "@/lib/case-browse"

// one tint per library group, all from the Raise Maths palette
const TONE: Record<string, string> = {
  night: "bg-brand-navy text-white",
  consumer: "bg-sky text-brand-blue",
  health: "bg-ok-soft text-ok",
  fintech: "bg-brand-blue text-white",
  saas: "bg-soft text-brand-navy ring-1 ring-inset ring-line",
  hardware: "bg-warn-soft text-warn",
}

export function CaseBadge({ name, group, size = 32 }: { name: string; group?: string; size?: number }) {
  return (
    <span aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.44) }}
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold leading-none ${TONE[group ?? ""] ?? TONE.consumer}`}>
      {initialOf(name)}
    </span>
  )
}
