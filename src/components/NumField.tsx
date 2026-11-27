import { useEffect, useRef, useState } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { srcText, SRC_TONE, type Src } from "@/lib/provenance"
import { cleanDecimal, moneyChars, needsRawText, parseMoney, withCommas } from "@/lib/parse-input"

type Props = {
  id: string
  label: string
  value: number
  onChange: (v: number) => void
  prefix?: string
  suffix?: string
  decimal?: boolean
  src?: Src
  help?: string
}

/** Number input that shows thousands separators while you type, keeps the caret in place, and says where the number came from.
 *  Money fields take "250k", "1.5m" or "1,5m"; decimal fields take a comma as the decimal point ("12,5"). */
export function NumField({ id, label, value, onChange, prefix, suffix, decimal, src, help }: Props) {
  const ref = useRef<HTMLInputElement>(null)
  const fmt = (v: number) => (decimal ? String(v) : withCommas(Math.round(v)))
  const [text, setText] = useState(fmt(value))

  // pick up outside changes (presets, reset, imports)
  useEffect(() => {
    const parsed = decimal ? cleanDecimal(text).value : parseMoney(text)
    if (parsed !== value) setText(fmt(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (decimal) {
      const { text: t, value: v } = cleanDecimal(raw)
      setText(t)
      onChange(v)
      return
    }
    // "250k", "1.5m", "1,5": keep the text as typed until the field loses focus, so the decimal isn't eaten
    const typed = moneyChars(raw)
    if (needsRawText(typed)) {
      setText(typed)
      onChange(parseMoney(typed))
      return
    }
    const caret = e.target.selectionStart ?? raw.length
    const digitsBefore = raw.slice(0, caret).replace(/\D/g, "").length
    const n = parseMoney(typed)
    const next = typed.replace(/\D/g, "") === "" ? "" : withCommas(n)
    setText(next)
    onChange(n)
    requestAnimationFrame(() => {
      const el = ref.current
      if (!el) return
      let seen = 0, pos = 0
      while (pos < next.length && seen < digitsBefore) { if (/\d/.test(next[pos])) seen++; pos++ }
      el.setSelectionRange(pos, pos)
    })
  }

  // tidy "250k" into "250,000" once the founder moves on
  const blur = () => { if (!decimal && needsRawText(text)) setText(text.replace(/\D/g, "") === "" ? "" : withCommas(parseMoney(text))) }

  const kind = src?.kind ?? "example"
  const title = src?.kind === "deck" ? `Read from ${src.note ?? "your file"}` : src?.kind === "you" ? "You typed this" : src?.kind === "advisor" ? "Applied from Bob"
    : src?.kind === "source" ? `Quoted: ${src.note ?? "public source"}` : src?.kind === "derived" ? `Arithmetic on quoted figures: ${src.note ?? ""}` : src?.kind === "est" ? `Assumption${src.note ? `: ${src.note}` : ""}. Change it to your real number.` : "Example data"

  return (
    <div className="grid gap-1.5 min-w-0">
      <label htmlFor={id} className="flex min-h-[20px] items-end justify-between gap-2 sm:min-h-[34px] text-[13px] font-medium leading-tight text-foreground">
        <span className="flex items-center gap-1.5">
          {label}
          {help && (
            <Tooltip>
              <TooltipTrigger type="button" aria-label={`What is ${label}?`} className="grid size-4 place-items-center rounded-full bg-soft text-[10px] font-bold text-muted-foreground hover:bg-line">?</TooltipTrigger>
              <TooltipContent className="max-w-[260px] bg-navy text-white font-normal leading-snug text-[12px]">{help}</TooltipContent>
            </Tooltip>
          )}
        </span>
        <span title={title} className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] ${SRC_TONE[kind]}`}>{srcText(src)}</span>
      </label>
      <div className="flex min-h-[48px] items-center rounded-xl border border-line bg-soft px-3.5 transition-colors focus-within:border-brand-blue focus-within:bg-card focus-within:shadow-[0_0_0_4px_hsl(var(--sky))]">
        {prefix && <span className="text-muted-foreground">{prefix}</span>}
        <input
          ref={ref}
          id={id}
          inputMode={decimal ? "decimal" : "numeric"}
          autoComplete="off"
          value={text}
          onChange={handle}
          onBlur={blur}
          className="w-full min-w-0 bg-transparent px-1.5 py-2.5 font-mono text-[16px] font-medium tabular-nums outline-none"
        />
        {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
      </div>
      {(kind === "source" || kind === "derived" || (kind === "est" && src?.note)) && <span className="text-[11px] leading-snug text-muted-foreground">{src?.note}</span>}
    </div>
  )
}
