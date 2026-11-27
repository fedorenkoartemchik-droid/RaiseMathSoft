// Real startups from the case library in the picked industry: the third comparison on the Compare tab.
// Same industry first; if there are none, the case library's broader group (e.g. healthtech → health) stands in.
import { PRESETS } from "@/lib/model"
import { CURRENCIES, money } from "@/lib/format"
import { INDUSTRIES } from "@/lib/benchmarks"
import { CaseBadge } from "@/components/CaseBadge"

const GROUP_OF: Record<string, string> = { saas: "saas", ai: "saas", fintech: "fintech", healthtech: "health", biotech: "health", medical_devices: "health", hardware: "hardware", energy: "hardware" }

export function SimilarCases({ industry, current, onLoad, onAll }: { industry: string; current: string; onLoad: (k: string) => void; onAll: () => void }) {
  const real = Object.keys(PRESETS).filter(k => PRESETS[k].real)
  const byScore = (a: string, b: string) => (PRESETS[b].score ?? 0) - (PRESETS[a].score ?? 0)
  const exact = industry === "all" ? real : real.filter(k => PRESETS[k].industry === industry)
  const group = GROUP_OF[industry]
  const ks = (exact.length ? exact : group ? real.filter(k => PRESETS[k].group === group) : real).sort(byScore).slice(0, 6)
  const label = INDUSTRIES.find(i => i.id === industry)?.label ?? "your industry"

  return (
    <div className="grid gap-3 rounded-[18px] bg-card lift p-5 sm:p-6">
      <div>
        <div className="text-[13px] font-medium text-muted-foreground">Who did it before you?</div>
        <div className="mt-0.5 text-[clamp(19px,2.2vw,23px)] font-semibold leading-tight tracking-[-0.025em]">Real {industry === "all" ? "startups" : `${label} startups`}, with their real numbers</div>
        {!exact.length && <p className="mt-1 text-[12px] text-muted-foreground">No case in this exact industry yet, so these are the closest ones.</p>}
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {ks.map(k => { const p = PRESETS[k]; return (
          <button key={k} type="button" onClick={() => onLoad(k)} className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors hover:border-brand-blue ${current === k ? "border-brand-blue bg-sky/50" : "border-line bg-card"}`}>
            <CaseBadge name={p.inputs.name} group={p.group} />
            <span className="grid min-w-0 gap-0.5"><b className="truncate font-semibold">{p.inputs.name}</b>
            <span className="text-[13px] text-muted-foreground">{p.inputs.raise > 0 ? `Raised ${money(p.inputs.raise, CURRENCIES.find(c => c.code === p.ccy)?.sym ?? "")} · ` : "No raise · "}{p.asOf?.slice(0, 4)}</span></span>
          </button>
        ) })}
      </div>
      <p className="text-[12px] text-muted-foreground">Open one to load its numbers into the tool and compare it with yours. <button type="button" onClick={onAll} className="font-semibold text-brand-blue underline">See all 54 cases</button></p>
    </div>
  )
}
