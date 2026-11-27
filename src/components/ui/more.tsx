import type { ReactNode } from "react"
import { useLang } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** A folded "How this works" line: the headline stays short, the explanation and its sources open on click.
 *  Native <details>, so it works without JS state and inside the single-file edition. */
export function More({ label, children, className, tone = "muted" }: { label?: string; children: ReactNode; className?: string; tone?: "muted" | "ink" }) {
  const { lang } = useLang()
  const text = label ?? (lang === "es" ? "Cómo funciona" : "How this works")
  return (
    <details className={cn("group text-[13px]", tone === "ink" ? "text-ink-fg/75" : "text-muted-foreground", className)}>
      <summary className={cn("inline-flex cursor-pointer list-none select-none items-center gap-1 font-semibold [&::-webkit-details-marker]:hidden", tone === "ink" ? "text-ink-fg/85 hover:text-ink-fg" : "text-brand-blue hover:underline")}>
        {text}<span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="mt-2 leading-relaxed">{children}</div>
    </details>
  )
}
