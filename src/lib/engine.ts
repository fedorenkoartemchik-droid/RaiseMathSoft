// @ts-nocheck
// Raise Maths engine: deterministic, no AI. Mirrors raise-maths/engine.js (tested against YC SAFE guide).


  // ---------- Runway & milestones ----------
  function runway({ cashNow = 0, raise, monthlyBurn, fundraiseMonths = 6 }) {
    const cash = cashNow + raise;
    const months = cash / monthlyBurn;
    const raiseBy = Math.max(0, months - fundraiseMonths);
    return {
      cash, months, raiseBy, fundraiseMonths,
      trace: [
        `cash = cash now ${fmt(cashNow)} + raise ${fmt(raise)} = ${fmt(cash)}`,
        `runway = ${fmt(cash)} / ${fmt(monthlyBurn)} a month = ${months.toFixed(1)} months`,
        `start next raise by month ${raiseBy.toFixed(1)} (runway − ${fundraiseMonths}-month raise window)`
      ]
    };
  }

  // Monthly growth needed to go from mrrNow to mrrTarget within `months`.
  function requiredGrowth({ mrrNow, mrrTarget, months }) {
    if (months <= 0) return { rate: Infinity, trace: ["no time left before the raise window"] };
    const rate = Math.pow(mrrTarget / mrrNow, 1 / months) - 1;
    return {
      rate,
      trace: [`growth = (${fmt(mrrTarget)} / ${fmt(mrrNow)})^(1/${months.toFixed(1)}) − 1 = ${(rate * 100).toFixed(1)}% a month`]
    };
  }

  // Months to reach target at a given monthly growth rate.
  function monthsToTarget({ mrrNow, mrrTarget, rate }) {
    if (rate <= 0) return Infinity;
    return Math.log(mrrTarget / mrrNow) / Math.log(1 + rate);
  }

  // ---------- Priced round with converting instruments ----------
  // existing: fully diluted shares before the round, split into
  //   { founders, otherHolders (options granted/promised), unissuedPool }
  // instruments: [{ id, kind: "postSafe"|"preSafe"|"asa", amount, cap, discount }]
  //   postSafe: YC post-money SAFE (cap is post-money cap)
  //   preSafe / asa: converts at min(cap price, round price × (1 − discount))
  //     (UK Advance Subscription Agreement behaves like this; cap optional)
  // round: { newMoney, preMoney, poolTargetPost, poolIncreaseOverride? }
  function pricedRound({ existing, instruments = [], round }) {
    const S0 = existing.founders + (existing.otherHolders || 0) + (existing.unissuedPool || 0);
    const u0 = existing.unissuedPool || 0;
    const posts = instruments.filter(i => i.kind === "postSafe");
    const others = instruments.filter(i => i.kind !== "postSafe");
    const postPctSum = posts.reduce((s, i) => s + i.amount / i.cap, 0);
    const P = round.preMoney + round.newMoney;

    let price = round.preMoney / S0, inc = 0, conv = {};
    for (let iter = 0; iter < 500; iter++) {
      // pre-money SAFEs / ASAs
      let otherShares = 0;
      for (const i of others) {
        const capPrice = i.cap ? i.cap / (S0 + inc) : Infinity;
        const discPrice = price * (1 - (i.discount || 0));
        const sh = i.amount / Math.min(capPrice, discPrice);
        conv[i.id] = sh; otherShares += sh;
      }
      // post-money SAFEs (YC): Company Capitalization excludes new money and pool increase
      const C = (S0 + otherShares) / (1 - postPctSum);
      let postShares = 0;
      for (const i of posts) {
        const capShares = C * (i.amount / i.cap);
        const discShares = i.discount ? i.amount / (price * (1 - i.discount)) : 0;
        const roundShares = i.amount / price;
        const sh = Math.max(capShares, discShares, roundShares);
        conv[i.id] = sh; postShares += sh;
      }
      const preRoundShares = S0 + otherShares + postShares; // before pool increase
      // pool increase so unissued pool = target % of post-round FD
      let newInc;
      if (round.poolIncreaseOverride != null) newInc = round.poolIncreaseOverride;
      else {
        const t = round.poolTargetPost || 0, k = t * P / round.preMoney;
        newInc = Math.max(0, (k * preRoundShares - u0) / (1 - k));
      }
      const newPrice = round.preMoney / (preRoundShares + newInc);
      const done = Math.abs(newPrice - price) < 1e-12 && Math.abs(newInc - inc) < 1e-6;
      price = newPrice; inc = newInc;
      if (done) break;
    }
    const convTotal = Object.values(conv).reduce((a, b) => a + b, 0);
    const preRoundShares = S0 + convTotal + inc;
    const newShares = round.newMoney / price;
    const total = preRoundShares + newShares;
    const pct = x => x / total;

    const table = [
      { holder: "Founders", shares: existing.founders, pct: pct(existing.founders) },
      ...(existing.otherHolders ? [{ holder: "Options granted/promised", shares: existing.otherHolders, pct: pct(existing.otherHolders) }] : []),
      ...instruments.map(i => ({ holder: i.label || i.id, shares: conv[i.id], pct: pct(conv[i.id]), kind: i.kind })),
      { holder: "New investors", shares: newShares, pct: pct(newShares) },
      { holder: "Unissued option pool", shares: u0 + inc, pct: pct(u0 + inc) }
    ];
    return {
      price, poolIncrease: inc, newShares, total, table,
      founderPct: pct(existing.founders),
      newInvestorPct: pct(newShares),
      // what the round actually pays for the shares that existed before it
      effectivePreMoney: S0 * price,
      trace: [
        `pre-round fully diluted shares = ${int(S0)}`,
        ...instruments.map(i => `${i.label || i.id}: ${fmt(i.amount)} converts into ${int(conv[i.id])} shares`),
        `pool top-up = ${int(inc)} shares so the unissued pool is ${(round.poolTargetPost * 100 || 0).toFixed(0)}% after the round`,
        `price = ${fmt(round.preMoney)} / ${int(preRoundShares)} shares = ${price.toFixed(4)} a share`,
        `new money ${fmt(round.newMoney)} / ${price.toFixed(4)} = ${int(newShares)} new shares; total ${int(total)}`,
        `headline pre-money ${fmt(round.preMoney)} vs effective ${fmt(S0 * price)} for the shares that existed before`
      ]
    };
  }

  // ---------- Investor fit ----------
  // Lead typically takes 40–60% of the round (heuristic, flagged in report).
  function leadCheque({ raise, postMoney, leadShareLow = 0.4, leadShareHigh = 0.6 }) {
    const lo = raise * leadShareLow, hi = raise * leadShareHigh;
    return { lo, hi, ownLo: lo / postMoney, ownHi: hi / postMoney,
      trace: [`lead cheque = ${Math.round(leadShareLow*100)}–${Math.round(leadShareHigh*100)}% of ${fmt(raise)} = ${fmt(lo)}–${fmt(hi)}`,
              `lead ownership = ${(lo/postMoney*100).toFixed(1)}–${(hi/postMoney*100).toFixed(1)}% of ${fmt(postMoney)} post-money`] };
  }

  // ---------- Verdicts (benchmarks are sourced in the page) ----------
  function verdicts({ runwayMonths, dilution, region, requiredRate, currentRate }) {
    const v = {};
    v.runway = runwayMonths >= 24 ? "good" : runwayMonths >= 18 ? "warn" : "bad";
    const band = region === "uk" ? [0.25, 0.30] : [0.20, 0.30];
    v.dilution = dilution <= band[0] ? "good" : dilution <= band[1] ? "warn" : "bad";
    v.growth = !isFinite(requiredRate) ? "bad" : currentRate >= requiredRate ? "good" : currentRate >= requiredRate * 0.7 ? "warn" : "bad";
    return v;
  }

  // ---------- Number validator for AI-written slides ----------
  // Pulls every number out of text and checks it against allowed engine values.
  function extractNumbers(text) {
    const out = [];
    const re = /([£$€])?(\d+(?:[.,]\d+)*)\s?(bn\b|k\b|m\b|%|x\b)?/gi;
    let m;
    while ((m = re.exec(text))) {
      let n = parseFloat(m[2].replace(/,/g, ""));
      const unit = (m[3] || "").trim().toLowerCase();
      if (unit === "k") n *= 1e3; else if (unit === "m") n *= 1e6; else if (unit === "bn") n *= 1e9;
      out.push({ raw: m[0].trim(), value: n, unit });
    }
    return out;
  }
  function validateNumbers(text, allowed, tolerance = 0.02) {
    const nums = extractNumbers(text);
    const bad = nums.filter(n => {
      return !allowed.some(a => {
        if (a === 0) return n.value === 0;
        const rel = Math.abs(n.value - a) / Math.abs(a);
        return rel <= tolerance;
      });
    });
    return { ok: bad.length === 0, bad, checked: nums.length };
  }

  // ---------- helpers ----------
  function fmt(x) {
    if (!isFinite(x)) return "∞";
    return Math.round(x).toLocaleString("en-GB");
  }
  function int(x) { return Math.round(x).toLocaleString("en-GB"); }


export const RaiseMaths = { runway, requiredGrowth, monthsToTarget, pricedRound, leadCheque, verdicts, extractNumbers, validateNumbers, fmt };
