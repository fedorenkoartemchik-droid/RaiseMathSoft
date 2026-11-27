import { describe, expect, it } from "vitest"
import { nextRound, listing, type After } from "@/lib/downside"
import { buildModel, PRESETS } from "@/lib/model"

// 8M founder shares, 2M sold this round at €1: post-money €10M
const a: After = { founders: 8_000_000, total: 10_000_000, investorShares: 2_000_000, price: 1 }

describe("down round", () => {
  it("a flat round just dilutes by the new money", () => {
    const r = nextRound(a, 2_500_000, 0, "ratchet")
    expect(r.price).toBeCloseTo(1)
    expect(r.extra).toBe(0)
    expect(r.newShares).toBeCloseTo(2_500_000)
    expect(r.founderPct).toBeCloseTo(8 / 12.5)
  })
  it("with no protection the lower price only means more new shares", () => {
    const r = nextRound(a, 2_500_000, 0.5, "none")
    expect(r.preMoney).toBeCloseTo(5_000_000)
    expect(r.price).toBeCloseTo(0.5)
    expect(r.extra).toBe(0)
    expect(r.founderPct).toBeCloseTo(8 / 15)
    expect(r.founderValue).toBeCloseTo(4_000_000)
  })
  it("full ratchet reprices the old investors to the new price", () => {
    const r = nextRound(a, 2_500_000, 0.5, "ratchet")
    // price = (5M − 2M × 1) / (10M − 2M) = 0.375; the old investors now hold 2M / 0.375 = 5.33M shares
    expect(r.price).toBeCloseTo(0.375)
    expect(a.investorShares + r.extra).toBeCloseTo(2_000_000 / 0.375)
    expect(r.price * (a.total + r.extra)).toBeCloseTo(5_000_000) // pre-money includes the free shares
    expect(r.founderPct).toBeLessThan(nextRound(a, 2_500_000, 0.5, "none").founderPct)
  })
  it("broad-based weighted average lands between none and full ratchet", () => {
    const none = nextRound(a, 2_500_000, 0.5, "none"), wa = nextRound(a, 2_500_000, 0.5, "weighted"), fr = nextRound(a, 2_500_000, 0.5, "ratchet")
    expect(wa.extra).toBeGreaterThan(0)
    expect(wa.founderPct).toBeLessThan(none.founderPct)
    expect(wa.founderPct).toBeGreaterThan(fr.founderPct)
    // NVCA formula holds at the solution: CP2 = CP1 × (A + B) / (A + C)
    const cp2 = 1 * (a.total + 2_500_000) / (a.total + 2_500_000 / wa.price)
    expect(2_000_000 / cp2).toBeCloseTo(a.investorShares + wa.extra, 0)
    expect(wa.price * (a.total + wa.extra)).toBeCloseTo(5_000_000)
  })
  it("a ratchet deeper than the old investors' money can't be priced", () => {
    const r = nextRound(a, 2_500_000, 0.85, "ratchet") // pre €1.5M < €2M the old investors paid
    expect(r.ok).toBe(false)
  })
})

describe("listing below the last private price", () => {
  it("cuts the founders' paper value by the discount", () => {
    const l = listing(a, 0.2, false)
    expect(l.price).toBeCloseTo(0.8)
    expect(l.valuePrivate).toBeCloseTo(8_000_000)
    expect(l.valuePublic).toBeCloseTo(6_400_000)
    expect(l.gap).toBeCloseTo(1_600_000)
    expect(l.founderPct).toBeCloseTo(0.8)
  })
  it("an IPO ratchet tops the investors up so their stake is worth what they paid", () => {
    const l = listing(a, 0.2, true)
    expect((a.investorShares + l.extra) * l.price).toBeCloseTo(2_000_000)
    expect(l.founderPct).toBeCloseTo(8 / 10.5)
  })
})

describe("runs on the real model", () => {
  it("uses the round the cap table shows", () => {
    const p = PRESETS.blckout
    const m = buildModel(p.inputs, p.region, p.ccy)
    const after = { founders: 10_000_000, total: m.pr.total, investorShares: m.pr.newShares, price: m.pr.price }
    const flat = nextRound(after, m.raise, 0, "weighted")
    expect(flat.price).toBeCloseTo(m.pr.price)
    expect(after.price * after.total).toBeCloseTo(m.post, -1)
  })
})
