// What happens to the founders if the price goes down later: a down round with anti-dilution, or a listing below the
// last private price. Pure maths, no React, so tests can check every number.
//
// Anti-dilution formulas follow the NVCA model Certificate of Incorporation (section 4.4):
//   broad-based weighted average: CP2 = CP1 × (A + B) / (A + C)
//     A = fully diluted shares before the new issue, B = shares the new money would buy at CP1,
//     C = shares actually issued in the new round
//   full ratchet: CP2 = the new round's price
// The new investors set their price on a pre-money that already includes any anti-dilution shares, so the extra
// shares come out of everyone who was there before, mostly the founders.

export type Protection = "none" | "weighted" | "ratchet"

/** The cap table straight after this round, as the round maths returns it. */
export type After = {
  founders: number      // founders' shares
  total: number         // fully diluted shares after the round
  investorShares: number // shares the new investors bought in this round
  price: number         // price a share this round
}

export type NextRound = {
  ok: boolean           // false when the down round is too deep to price (anti-dilution would eat the whole pre-money)
  price: number         // next round's price a share
  preMoney: number
  extra: number         // free shares to this round's investors from anti-dilution
  newShares: number     // shares bought in the next round
  total: number
  founderPct: number
  founderValue: number  // founders' shares × next round's price
}

/**
 * The next round, raising `raise` at a pre-money `drop` below this round's post-money (0.3 = 30% lower).
 * drop = 0 is a flat round, the comparison the card shows next to the down round.
 */
export function nextRound(a: After, raise: number, drop: number, protection: Protection): NextRound {
  const post = a.price * a.total
  const pre = post * (1 - Math.min(0.99, Math.max(0, drop)))
  const cp1 = a.price
  let extra = 0, price = pre / a.total, ok = true
  if (protection === "ratchet" && drop > 0) {
    // price × (total + extra) = pre and extra = investorShares × (cp1 / price − 1), solved for price
    price = (pre - a.investorShares * cp1) / (a.total - a.investorShares)
    // the old investors' money is worth more than the whole new pre-money: a ratchet would hand them everything
    if (!(price > 0) || !isFinite(price)) { ok = false; price = NaN }
    else extra = a.investorShares * (cp1 / price - 1)
  } else if (protection === "weighted" && drop > 0) {
    for (let i = 0; i < 500; i++) {
      const cp2 = cp1 * (a.total + raise / cp1) / (a.total + raise / price)
      const nextExtra = Math.max(0, a.investorShares * (cp1 / cp2 - 1))
      const nextPrice = pre / (a.total + nextExtra)
      const done = Math.abs(nextExtra - extra) < 1e-6 && Math.abs(nextPrice - price) < 1e-12
      extra = nextExtra; price = nextPrice
      if (done) break
    }
  }
  if (!ok) return { ok, price, preMoney: pre, extra: NaN, newShares: NaN, total: NaN, founderPct: NaN, founderValue: NaN }
  const newShares = raise > 0 ? raise / price : 0
  const total = a.total + extra + newShares
  return { ok, price, preMoney: pre, extra, newShares, total, founderPct: a.founders / total, founderValue: a.founders * price }
}

export type Listing = {
  price: number         // listing price a share
  extra: number         // shares from an IPO ratchet, if the investors have one
  founderPct: number
  valuePrivate: number  // founders' shares at the last private price
  valuePublic: number   // founders' shares at the listing price
  gap: number           // valuePrivate − valuePublic
}

/**
 * A listing `discount` below the last private price a share (0.2 = 20% lower). With `ipoRatchet`, this round's
 * investors get enough extra shares that their stake is worth what they paid, the way an IPO ratchet works.
 * New shares sold in the IPO itself are left out: this shows the price effect alone.
 */
export function listing(a: After, discount: number, ipoRatchet: boolean): Listing {
  const d = Math.min(0.99, Math.max(0, discount))
  const price = a.price * (1 - d)
  const extra = ipoRatchet && d > 0 ? a.investorShares * (a.price / price - 1) : 0
  const total = a.total + extra
  const valuePrivate = a.founders * a.price, valuePublic = a.founders * price
  return { price, extra, founderPct: a.founders / total, valuePrivate, valuePublic, gap: valuePrivate - valuePublic }
}
