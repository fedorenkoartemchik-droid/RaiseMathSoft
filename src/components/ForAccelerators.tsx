// "For accelerators and angel networks": the second buyer. One short section, one offer (cohort seats), no claims we
// can't back: programmes don't see founders' numbers; each founder brings the same one-pager to a review.
import { SPAIN_META } from "@/lib/spain"
import { openUpgrade } from "@/lib/paid"
import { PRICES } from "@/components/Upgrade"

export function ForAccelerators() {
  const cards: [string, string, string][] = [
    ["Same format for every founder", "Runway, the raise, dilution and use of funds on one page, built the same way for the whole cohort.", "bg-soft"],
    [`${SPAIN_META.companies.toLocaleString("en-GB")} Spanish companies`, "Founders see how companies of their sector and age actually did, from filed accounts.", "bg-soft"],
    ["One code, no admin", "You buy the seats; founders join with a code and get every Pro tool for six months.", "bg-soft"],
  ]
  return (
    <section id="accelerators" className="gutter scroll-mt-24 py-20 md:py-24" aria-labelledby="acc-title">
      <div className="grid gap-3 md:grid-cols-2 md:gap-10">
        <h2 id="acc-title" className="max-w-[16ch] text-[clamp(36px,4.6vw,60px)] font-bold leading-[1.02] tracking-[-0.045em]">For accelerators, schools and programmes</h2>
        <p className="max-w-[46ch] self-end text-[18px] leading-relaxed text-muted-foreground">Your founders walk into demo day knowing their runway, their round and what they give away.</p>
      </div>
      <div className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-3.5">
        {cards.map(([t, d, tone]) => (
          <div key={t} className={`grid content-start gap-2 rounded-[24px] p-6 ${tone}`}>
            <b className="text-[19px] font-semibold tracking-[-0.02em]">{t}</b>
            <span className="text-[15px] leading-relaxed text-muted-foreground">{d}</span>
          </div>
        ))}
      </div>
      <div className="mt-3.5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[24px] bg-navy px-6 py-5 text-white">
        <span className="min-w-0 flex-1 basis-[260px] text-[16px]"><b className="text-[22px] font-semibold tracking-[-0.02em]">€{PRICES.cohort}</b> per cohort · 20 founders · 6 months</span>
        <button type="button" onClick={() => openUpgrade()} className="rm-cta rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold text-navy">Get cohort seats</button>
      </div>
    </section>
  )
}
