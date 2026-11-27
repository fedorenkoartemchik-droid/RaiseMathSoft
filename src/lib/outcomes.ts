// Winners and shutdowns: real companies, real published numbers, sorted by how they ended.
// Two groups, read separately and never pooled:
//   IPO     — 68 venture-backed software companies at IPO. Revenue, cost of revenue, operating income and prior-year
//             revenue are the S-1 / F-1 figures as compiled by Blossom Street Ventures (two pages, cited per row).
//             Left out on purpose: 13 private-equity buyouts that re-listed (McAfee, Informatica, Dynatrace…). They
//             weren't startups at IPO, so they'd flatter the group.
//   Shutdown — startups that closed, went bankrupt or were sold for parts, with the funding, dates and (rarely)
//             revenue or burn that the press or the founders published. Most never publish revenue, so the ratios
//             below have far fewer shutdown cases than IPO cases. The UI shows each ratio's count and never
//             compares two medians when either side has fewer than MIN_N cases.
// What this can't show: why companies win. Both groups are survivors of their own kind (IPOs that happened,
// shutdowns big enough to be reported). It shows what the two groups looked like, not what to copy.
// Money is USD unless ccy says otherwise. Every row carries at least one source; outcomes.test.ts checks that.

export type Cite = { label: string; url: string }
export type Ending = "ipo" | "shutdown"
export type OutcomeCase = {
  id: string
  name: string
  ending: Ending
  sector: string
  country: string
  founded?: number
  ended?: number
  ccy?: "USD" | "EUR"
  /** total equity raised before the ending, as published ("over $X" is stored as X) */
  raised?: number
  /** last full year of revenue before the ending */
  revenue?: number
  /** the year before that, for growth */
  revenuePrev?: number
  /** cost of revenue, for gross margin */
  cogs?: number
  /** operating income (negative = loss) in the revenue year; includes share-based pay */
  opIncome?: number
  /** a loss or burn for one year, when the source gives burn instead of operating income */
  burnYear?: number
  /** true when a figure is a bound, not a point ("six-figure revenue"): the note says which way */
  bound?: string
  note?: string
  cites: Cite[]
}

export const MIN_N = 5

const BS_BURN: Cite = { label: "Blossom Street Ventures, revenue to burn at IPO (S-1 figures)", url: "https://www.blossomstreetventures.com/saas-metric/revenue-to-burn-at-ipo" }
const BS_GROWTH: Cite = { label: "Blossom Street Ventures, YoY growth at IPO (S-1 figures)", url: "https://www.blossomstreetventures.com/saas-metric/yoy-growth-at-ipo" }
const CBI: Cite = { label: "CB Insights, startup failure post-mortems (updated 28 May 2024)", url: "https://www.cbinsights.com/research/startup-failure-post-mortem/" }
const TC_WEWORK: Cite = { label: "TechCrunch, Most tech companies aren't WeWork (24 Jan 2020)", url: "https://techcrunch.com/2020/01/24/most-tech-companies-arent-wework/" }

function W(name: string, ticker: string, revenue: number, revenuePrev: number | null, cogs: number, opIncome: number): OutcomeCase {
  return { id: "ipo-" + ticker.toLowerCase(), name, ending: "ipo", sector: "Software", country: "US-listed", revenue, revenuePrev: revenuePrev ?? undefined, cogs, opIncome, note: `IPO ticker ${ticker}; fiscal year before the IPO`, cites: [BS_BURN, BS_GROWTH] }
}

const IPOS: OutcomeCase[] = [
  W("MongoDB", "MDB", 101358000, 65271000, 29867000, -85947000),
  W("SendGrid", "SEND", 111888000, 79929000, 29507000, -5548000),
  W("Dropbox", "DBX", 1106000000, 844800000, 368900000, -114500000),
  W("Zuora", "ZUO", 167926000, 113008000, 79906000, -46278000),
  W("DocuSign", "DOCU", 518504000, 381459000, 118273000, -51653000),
  W("Smartsheet", "SMAR", 111253000, 66964000, 21682000, -48978000),
  W("Zscaler", "ZS", 125717000, 80325000, 27472000, -35073000),
  W("SurveyMonkey", "SVMK", 218773000, 207295000, 62679000, -19017000),
  W("PagerDuty", "PD", 117823000, 79630000, 17255000, -42321000),
  W("Zoom", "ZM", 330517000, 151478000, 61001000, 6167000),
  W("Fastly", "FSLY", 144563000, 104900000, 65499000, -29138000),
  W("Slack", "WORK", 400552000, 220544000, 51301000, -154208000),
  W("CrowdStrike", "CRWD", 249824000, 118752000, 87238000, -136864000),
  W("Livongo", "LVGO", 68431000, 30850000, 20269000, -36205000),
  W("Health Catalyst", "HCAT", 112574000, 73081000, 59852000, -52683000),
  W("Datadog", "DDOG", 198077000, 100761000, 46529000, -11033000),
  W("Cloudflare", "NET", 192674000, 134915000, 43537000, -84899000),
  W("Sprout Social", "SPT", 102707000, 78813000, 28154000, -47268000),
  W("Bill.com", "BILL", 108351000, 64865000, 29918000, -9803000),
  W("Snowflake", "SNOW", 264748000, 96666000, 116557000, -358088000),
  W("Unity", "U", 541779000, 380755000, 118597000, -150669000),
  W("Sumo Logic", "SUMO", 155056000, 103642000, 44498000, -86406000),
  W("JFrog", "FROG", 104716000, 63532000, 20035000, -6937000),
  W("Palantir", "PLTR", 742555000, 595409000, 242373000, -576444000),
  W("Asana", "ASAN", 142606000, 76770000, 19881000, -119631000),
  W("PubMatic", "PUBM", 113871000, 99264000, 36104000, 8509000),
  W("C3.ai", "AI", 156666000, 91605000, 38787000, -71497000),
  W("Qualtrics", "XM", 591155000, 401908000, 185491000, -994148000),
  W("ON24", "ONTF", 89133000, 82608000, 27141000, -16101000),
  W("Viant", "DSP", 164892000, 108355000, 94060000, 12795000),
  W("Olo", "OLO", 98424000, 50691000, 18668000, 16095000),
  W("DigitalOcean", "DOCN", 318380000, 254823000, 145532000, -15791000),
  W("Semrush", "SEMR", 124875000, 92109000, 29930000, -6145000),
  W("Similarweb", "SMWB", 93500000, 70600000, 21417000, -19660000),
  W("UiPath", "PATH", 607643000, 336156000, 65857000, -110323000),
  W("Alkami", "ALKT", 112142000, 73541000, 52986000, -35103000),
  W("DoubleVerify", "DV", 243917000, 182663000, 35750000, 45950000),
  W("Squarespace", "SQSP", 621149000, 484751000, 98337000, 40220000),
  W("ZipRecruiter", "ZIP", 418142000, 429559000, 54163000, 64432000),
  W("Procore", "PCOR", 289194000, 186396000, 53166000, -82624000),
  W("Sprinklr", "CXM", 386930000, 324276000, 122082000, -28791000),
  W("monday.com", "MNDY", 161123000, 78089000, 22488000, -150537000),
  W("Zeta Global", "ZETA", 368120000, 306051000, 148878000, 39481000),
  W("Doximity", "DOCS", 206897000, 116388000, 31196000, 53303000),
  W("Confluent", "CFLT", 236577000, 149805000, 75476000, -233175000),
  W("SentinelOne", "S", 93056000, 46474000, 39332000, -115519000),
  W("Couchbase", "BASE", 103285000, 82521000, 11617000, -33080000),
  W("Kaltura", "KLTR", 120440000, 97349000, 47665000, -8489000),
  W("Blend Labs", "BLND", 96029000, 50671000, 34289000, -75291000),
  W("Freshworks", "FRSH", 249659000, 172377000, 52492000, -56112000),
  W("ForgeRock", "FORG", 127634000, 104498000, 21328000, -32092000),
  W("Amplitude", "AMPL", 102464000, 68442000, 30483000, -24003000),
  W("GitLab", "GTLB", 152176000, 81227000, 18463000, -213884000),
  W("Enfusion", "ENFN", 79565000, 59027000, 21358000, 6074000),
  W("AvidXchange", "AVDX", 185927000, 149584000, 83754000, -46632000),
  W("Backblaze", "BLZE", 53784000, 40748000, 25801000, -3732000),
  W("Expensify", "EXFY", 88072000, 80460000, 32414000, 5670000),
  W("Weave", "WEAV", 79896000, 45746000, 34449000, -39571000),
  W("Braze", "BRZE", 150191000, 96364000, 54511000, -32152000),
  W("UserTesting", "USER", 102195000, 76633000, 29567000, -33966000),
  W("HashiCorp", "HCP", 211854000, 121261000, 41052000, -84009000),
  W("Samsara", "IOT", 249905000, 119865000, 75393000, -202711000),
  W("Klaviyo", "KVYO", 472748000, 290640000, 128025000, -55036000),
  W("Rubrik", "RBRK", 627892000, 599819000, 144962000, -306506000),
  W("OneStream", "OS", 374921000, 279324000, 114502000, -30512000),
  W("ServiceTitan", "TTAN", 614341000, 467734000, 237711000, -182864000),
  W("Figma", "FIG", 749011000, 504874000, 87514000, -877433000),
  W("Netskope", "NTSK", 538268000, 406883000, 190369000, -255741000),
]

// Capital raised before IPO, where a source states it per company. Compared with revenue in the same S-1 year.
const RAISED_BEFORE_IPO: Record<string, { raised: number; cite: Cite }> = {
  "ipo-zs": { raised: 148e6, cite: TC_WEWORK },
  "ipo-spt": { raised: 112e6, cite: TC_WEWORK },
  "ipo-zm": { raised: 161e6, cite: TC_WEWORK },
  "ipo-ddog": { raised: 148e6, cite: TC_WEWORK },
  "ipo-pd": { raised: 174e6, cite: TC_WEWORK },
  "ipo-work": { raised: 1390e6, cite: TC_WEWORK },
}
for (const c of IPOS) { const r = RAISED_BEFORE_IPO[c.id]; if (r) { c.raised = r.raised; c.cites = [...c.cites, r.cite] } }

const S = (c: Omit<OutcomeCase, "ending">): OutcomeCase => ({ ...c, ending: "shutdown" })

const SHUTDOWNS: OutcomeCase[] = [
  // ——— shutdowns where revenue or burn was published ———
  S({ id: "fast", name: "Fast", sector: "Fintech", country: "US", founded: 2019, ended: 2022, raised: 124.5e6, revenue: 1e6, burnYear: 120e6,
    bound: "revenue is an upper bound (\"six-figure\" in 2021); burn is the reported peak (\"as high as $10 million per month\")",
    cites: [{ label: "TechCrunch, 5 Apr 2022", url: "https://techcrunch.com/2022/04/05/fast-shuts-doors-after-slow-growth-high-burn-precluded-fundraising-options" }] }),
  S({ id: "convoy", name: "Convoy", sector: "Logistics", country: "US", founded: 2015, ended: 2023, raised: 836e6, revenue: 630e6,
    note: "revenue then fell to $320M in the first nine months of 2023; peak valuation $3.8B",
    cites: [CBI, { label: "Wikipedia, Convoy (company)", url: "https://en.wikipedia.org/wiki/Convoy_(company)" }, { label: "CNBC, 19 Oct 2023", url: "https://www.cnbc.com/2023/10/19/bezos-backed-freight-firm-convoy-shuts-down-read-ceo-memo-here.html" }] }),
  S({ id: "bench", name: "Bench", sector: "Fintech / SaaS", country: "Canada", founded: 2012, ended: 2024, raised: 100e6, revenue: 49e6, revenuePrev: 42e6, burnYear: 15e6,
    note: "fiscal years to March 2023 and 2024; lost almost $30M on $42M, then 'cut its losses in half' (so about $15M) on $49M; raised 'over $100 million'",
    cites: [{ label: "TechCrunch, 5 Feb 2025", url: "https://techcrunch.com/2025/02/05/bench-burned-through-135-million-before-shutting-down" }, { label: "Wikipedia, Bench Accounting", url: "https://en.wikipedia.org/wiki/Bench_Accounting" }] }),
  S({ id: "anki", name: "Anki", sector: "Hardware", country: "US", founded: 2010, ended: 2019, raised: 182e6, revenue: 100e6,
    note: "2017 revenue 'approached $100 million'; raised 'at least $182 million' (Crunchbase)",
    cites: [{ label: "Crunchbase News, 29 Apr 2019", url: "https://news.crunchbase.com/venture/robotic-startup-anki-is-shutting-down-after-raising-around-200m/" }, { label: "VentureBeat, 29 Apr 2019", url: "https://venturebeat.com/business/robotics-startup-anki-shuts-down-after-burning-through-almost-200-million" }] }),
  S({ id: "messenger", name: "The Messenger", sector: "Media", country: "US", founded: 2023, ended: 2024, revenue: 3e6, burnYear: 38e6,
    note: "$3M revenue and $38M burned in its first eight months (not annualised)",
    cites: [{ label: "Failory, 2024's biggest startup crashes (26 Dec 2024)", url: "https://newsletter.failory.com/p/2024-s-biggest-startup-crashes" }] }),
  S({ id: "beepi", name: "Beepi", sector: "Marketplace", country: "US", ended: 2017, raised: 150e6, burnYear: 84e6,
    note: "'burning through around $7 million a month' per an ex-employee; peak valuation $560M",
    cites: [{ label: "TechCrunch, 16 Feb 2017", url: "https://techcrunch.com/2017/02/16/car-startup-beepi-sold-for-parts-after-potential-exits-to-fair-and-then-dgdg-broke-down" }] }),
  S({ id: "sprig", name: "Sprig", sector: "Food delivery", country: "US", ended: 2017, raised: 56e6, burnYear: 10.2e6,
    note: "'losing $850,000 per month' (Bloomberg, via Fortune); raised 'more than $56 million'",
    cites: [{ label: "Fortune, 27 May 2017", url: "https://fortune.com/2017/05/27/sprig-shuts-down/" }] }),
  S({ id: "kubbo", name: "Kubbo", sector: "Logistics", country: "Spain", founded: 2019, ended: 2023, raised: 2.5e6, ccy: "EUR",
    note: "declared bankrupt with no assets; 'in four years barely billed hundreds of thousands'",
    cites: [{ label: "postmortem.es, Kubbo", url: "https://postmortem.es/postmortems/kubbo" }] }),
  S({ id: "shargo", name: "Shargo", sector: "Logistics", country: "Spain", founded: 2016, ended: 2026, ccy: "EUR",
    note: "€3.5M revenue across twenty cities (year not given), losses every year since 2016",
    cites: [{ label: "postmortem.es, Shargo", url: "https://postmortem.es/postmortems/shargo" }] }),
  S({ id: "tribu", name: "Tribu (Hueco)", sector: "Proptech", country: "Spain", founded: 2021, ended: 2025, raised: 1e6, ccy: "EUR", bound: "raised is an upper bound (\"<1M€\")",
    note: "expanded from 8 to 30 cities on under €1M; lost money every year",
    cites: [{ label: "postmortem.es, Tribu App Barcelona", url: "https://postmortem.es/postmortems/tribu-app-barcelona" }] }),
  S({ id: "casum", name: "Casum", sector: "Proptech", country: "Spain", founded: 2020, ended: 2024, ccy: "EUR",
    note: "capital-heavy model hit by the 2022–23 rate rises",
    cites: [{ label: "postmortem.es, Casum", url: "https://postmortem.es/postmortems/casum" }] }),

  // ——— shutdowns with funding and dates only ———
  S({ id: "olive", name: "Olive AI", sector: "Health AI", country: "US", founded: 2012, ended: 2023, raised: 852e6, note: "valued at $4B in 2021",
    cites: [{ label: "Becker's Hospital Review, 2 Nov 2023", url: "https://www.beckershospitalreview.com/digital-health/the-rise-and-fall-of-olive-ai-a-timeline" }] }),
  S({ id: "quibi", name: "Quibi", sector: "Media", country: "US", founded: 2018, ended: 2020, raised: 1750e6,
    cites: [{ label: "Crunchbase News, 21 Oct 2020", url: "https://news.crunchbase.com/startups/quibi-shutting-down/" }] }),
  S({ id: "zume", name: "Zume", sector: "Food / robotics", country: "US", ended: 2023, raised: 445e6,
    cites: [{ label: "Axios, 12 Jun 2023", url: "https://www.axios.com/2023/06/12/softbank-pizza-robot-shuts-down-zume-445-million" }] }),
  S({ id: "katerra", name: "Katerra", sector: "Construction", country: "US", founded: 2015, ended: 2021, raised: 2000e6,
    cites: [{ label: "Bloomberg via Yahoo Finance, 6 Jun 2021", url: "https://ca.finance.yahoo.com/news/softbank-backed-katerra-files-bankruptcy-051052519.html" }] }),
  S({ id: "homejoy", name: "Homejoy", sector: "Marketplace", country: "US", founded: 2010, ended: 2015, raised: 38e6,
    note: "founder: 'we weren't making enough money on our customers'",
    cites: [{ label: "Wikipedia, Homejoy", url: "https://en.wikipedia.org/wiki/Homejoy" }, { label: "Backchannel, Why Homejoy failed", url: "https://medium.com/backchannel/why-homejoy-failed-bb0ab39d901a" }] }),
  S({ id: "atrium", name: "Atrium", sector: "Legal tech", country: "US", founded: 2017, ended: 2020, raised: 75.5e6,
    cites: [{ label: "TechCrunch, 3 Mar 2020", url: "https://techcrunch.com/2020/03/03/atrium-shuts-down/" }] }),
  S({ id: "juicero", name: "Juicero", sector: "Hardware", country: "US", ended: 2017, raised: 118e6,
    cites: [{ label: "TechCrunch, 1 Sep 2017", url: "https://techcrunch.com/2017/09/01/rip-juicero-the-400-venture-backed-juice-machine" }] }),
  S({ id: "brandless", name: "Brandless", sector: "E-commerce", country: "US", ended: 2020, raised: 300e6, note: "'nearly $300 million in total funding'",
    cites: [{ label: "Axios, 11 Feb 2020", url: "https://www.axios.com/2020/02/11/brandless-e-commerce-softbank" }] }),
  S({ id: "munchery", name: "Munchery", sector: "Food delivery", country: "US", founded: 2010, ended: 2019, raised: 125e6,
    cites: [{ label: "TechCrunch, 21 Jan 2019", url: "https://techcrunch.com/2019/01/21/munchery-shuts-down" }] }),
  S({ id: "shyp", name: "Shyp", sector: "Logistics", country: "US", founded: 2013, ended: 2018, raised: 62.1e6,
    cites: [{ label: "Crunchbase News, 27 Mar 2018", url: "https://news.crunchbase.com/news/shyp-ceo-announces-end-delivery-startup" }] }),
  S({ id: "pebble", name: "Pebble", sector: "Hardware", country: "US", founded: 2009, ended: 2016, raised: 15.38e6, note: "venture money only; it also raised over $10M on Kickstarter",
    cites: [{ label: "TechCrunch, 7 Dec 2016", url: "https://techcrunch.com/2016/12/07/pebble-confirms-its-shutting-down-devs-and-software-going-to-fitbit" }] }),
  S({ id: "essential", name: "Essential", sector: "Hardware", country: "US", ended: 2020, raised: 330e6,
    cites: [{ label: "Fortune, 12 Feb 2020", url: "https://fortune.com/2020/02/12/essential-smartphone-maker-closes/" }] }),
  S({ id: "jawbone", name: "Jawbone", sector: "Hardware", country: "US", ended: 2017, raised: 929.9e6,
    cites: [{ label: "CB Insights, Jawbone valuation history", url: "https://www.cbinsights.com/blog/jawbone-valuation-history" }] }),
  S({ id: "doppler", name: "Doppler Labs", sector: "Hardware", country: "US", founded: 2013, ended: 2017, raised: 50e6,
    cites: [{ label: "Wikipedia, Doppler Labs", url: "https://en.wikipedia.org/wiki/Doppler_Labs" }] }),
  S({ id: "rdio", name: "Rdio", sector: "Media", country: "US", ended: 2015, raised: 125e6,
    cites: [{ label: "TechCrunch, 16 Nov 2015", url: "https://techcrunch.com/2015/11/16/confirmed-pandora-buys-key-rdio-assets-for-75m-in-cash-rdio-files-ch-11-to-shut-down" }] }),
  S({ id: "fridgenomore", name: "Fridge No More", sector: "Quick commerce", country: "US", ended: 2022, raised: 15e6,
    cites: [{ label: "Modern Retail, 3 Jan 2023", url: "https://www.modernretail.co/operations/the-rise-and-fall-of-15-minute-delivery-startups-an-oral-history/" }] }),
  S({ id: "buyk", name: "Buyk", sector: "Quick commerce", country: "US", ended: 2022, raised: 46e6,
    cites: [{ label: "Modern Retail, 3 Jan 2023", url: "https://www.modernretail.co/operations/the-rise-and-fall-of-15-minute-delivery-startups-an-oral-history/" }] }),
  S({ id: "tally", name: "Tally", sector: "Fintech", country: "US", ended: 2024, raised: 172e6,
    cites: [{ label: "Failory, 2024's biggest startup crashes", url: "https://newsletter.failory.com/p/2024-s-biggest-startup-crashes" }] }),
  S({ id: "lilium", name: "Lilium", sector: "Aviation", country: "Germany", founded: 2015, ended: 2024, raised: 1000e6, note: "'over $1 billion'",
    cites: [{ label: "Failory, 2024's biggest startup crashes", url: "https://newsletter.failory.com/p/2024-s-biggest-startup-crashes" }] }),
  S({ id: "northvolt", name: "Northvolt", sector: "Batteries", country: "Sweden", ended: 2024, raised: 13800e6,
    cites: [{ label: "Failory, 2024's biggest startup crashes", url: "https://newsletter.failory.com/p/2024-s-biggest-startup-crashes" }] }),
  S({ id: "builderai", name: "Builder.ai", sector: "AI / software", country: "UK", ended: 2025, raised: 445e6, note: "valued at $1.3B",
    cites: [{ label: "Unbiased Ventures, startup failure database", url: "https://www.unbiasedventures.ch/startup-failure-database/" }] }),
  S({ id: "pandion", name: "Pandion", sector: "Logistics", country: "US", founded: 2020, ended: 2025, raised: 125e6,
    cites: [{ label: "TechCrunch, 26 Jan 2025", url: "https://techcrunch.com/2025/01/26/2025-will-likely-be-another-brutal-year-of-failed-startups-data-suggests" }] }),
  S({ id: "easyknock", name: "EasyKnock", sector: "Proptech", country: "US", ended: 2024, raised: 455e6,
    cites: [{ label: "TechCrunch, 26 Jan 2025", url: "https://techcrunch.com/2025/01/26/2025-will-likely-be-another-brutal-year-of-failed-startups-data-suggests" }] }),
  S({ id: "moxion", name: "Moxion Power", sector: "Energy", country: "US", ended: 2024, raised: 195e6,
    cites: [{ label: "Unbiased Ventures, startup failure database", url: "https://www.unbiasedventures.ch/startup-failure-database/" }] }),
  S({ id: "mindstrong", name: "Mindstrong", sector: "Health", country: "US", ended: 2023, raised: 160e6, note: "'$160M+'",
    cites: [{ label: "Unbiased Ventures, startup failure database", url: "https://www.unbiasedventures.ch/startup-failure-database/" }] }),
  S({ id: "ghost", name: "Ghost Autonomy", sector: "Autonomous driving", country: "US", founded: 2017, ended: 2024, raised: 239e6, cites: [CBI] }),
  S({ id: "hyperloopone", name: "Hyperloop One", sector: "Transport", country: "US", ended: 2023, raised: 472e6, cites: [CBI] }),
  S({ id: "invision", name: "InVision", sector: "Software", country: "US", ended: 2024, raised: 350e6, cites: [CBI] }),
  S({ id: "zeus", name: "Zeus Living", sector: "Proptech", country: "US", ended: 2023, raised: 139e6, cites: [CBI] }),
  S({ id: "avail", name: "Avail", sector: "Health", country: "US", ended: 2023, raised: 138e6, cites: [CBI] }),
  S({ id: "superpedestrian", name: "Superpedestrian", sector: "Mobility", country: "US", founded: 2012, ended: 2023, raised: 118e6, cites: [CBI] }),
  S({ id: "phantomauto", name: "Phantom Auto", sector: "Logistics", country: "US", ended: 2024, raised: 86e6, cites: [CBI] }),
  S({ id: "walkingfish", name: "Walking Fish Therapeutics", sector: "Biotech", country: "US", ended: 2024, raised: 73e6, cites: [CBI] }),
  S({ id: "koyo", name: "Koyo", sector: "Fintech", country: "UK", founded: 2018, ended: 2023, raised: 11e6, note: "equity only; it also had $167M of debt", cites: [CBI] }),
  S({ id: "intergalactic", name: "Intergalactic Therapeutics", sector: "Biotech", country: "US", founded: 2020, ended: 2023, raised: 75e6, cites: [CBI] }),
  S({ id: "multichain", name: "Multichain", sector: "Crypto", country: "n/a", ended: 2023, raised: 60e6, cites: [CBI] }),
  S({ id: "recur", name: "Recur", sector: "Crypto", country: "US", founded: 2021, ended: 2023, raised: 55e6, cites: [CBI] }),
  S({ id: "casai", name: "Casai", sector: "Proptech", country: "Mexico", ended: 2023, raised: 28e6, note: "equity; plus $25M of debt", cites: [CBI] }),
  S({ id: "54gene", name: "54gene", sector: "Genomics", country: "Nigeria", ended: 2023, raised: 45e6, cites: [CBI] }),
  S({ id: "fronted", name: "Fronted", sector: "Fintech", country: "UK", ended: 2023, raised: 25e6, note: "'over $25M' of equity and debt", cites: [CBI] }),
  S({ id: "resson", name: "Resson", sector: "Agtech", country: "Canada", ended: 2023, raised: 25e6, cites: [CBI] }),
  S({ id: "bakx", name: "BAKX Therapeutics", sector: "Biotech", country: "US", ended: 2023, raised: 25e6, cites: [CBI] }),
  S({ id: "irl", name: "IRL", sector: "Social app", country: "US", ended: 2023, raised: 200e6, cites: [CBI] }),
  S({ id: "vedere", name: "Vedere Bio II", sector: "Biotech", country: "US", ended: 2023, raised: 77e6, cites: [CBI] }),
  S({ id: "fuzzy", name: "Fuzzy", sector: "Pet health", country: "US", founded: 2016, ended: 2023, raised: 80e6, cites: [CBI] }),
  S({ id: "buzzer", name: "Buzzer", sector: "Media", country: "US", ended: 2023, raised: 44e6, cites: [CBI] }),
  S({ id: "cana", name: "Cana Technology", sector: "Hardware", country: "US", ended: 2023, raised: 30e6, cites: [CBI] }),
  S({ id: "wyre", name: "Wyre", sector: "Crypto", country: "US", founded: 2017, ended: 2023, raised: 28e6, cites: [CBI] }),
  S({ id: "summation", name: "Summation Bio", sector: "Biotech", country: "US", ended: 2023, raised: 25e6, cites: [CBI] }),
  S({ id: "seeker", name: "Seeker Biologics", sector: "Biotech", country: "US", ended: 2023, raised: 24e6, cites: [CBI] }),
  S({ id: "tessera", name: "Tessera", sector: "Crypto", country: "US", founded: 2021, ended: 2023, raised: 22e6, cites: [CBI] }),
]

export const OUTCOMES: OutcomeCase[] = [...IPOS, ...SHUTDOWNS]

/** Published aggregates shown next to the cases, so the small samples sit in context. */
export const OUTCOME_CONTEXT = {
  ipoRaisedToArr: { value: 1.23, n: 21, text: "Across 21 US venture-backed software IPOs, the median company had raised 1.23× its yearly recurring revenue by the IPO.", cite: TC_WEWORK },
  shutdownsCarta: { y2024: 966, y2023: 769, text: "966 startups on Carta shut down in 2024, up from 769 in 2023.", cite: { label: "TechCrunch citing Carta, 26 Jan 2025", url: "https://techcrunch.com/2025/01/26/2025-will-likely-be-another-brutal-year-of-failed-startups-data-suggests" } },
  earlyStage: { value: 0.74, text: "74% of shutdowns since 2023 were pre-seed or seed companies.", cite: { label: "TechCrunch citing SimpleClosure, 26 Jan 2025", url: "https://techcrunch.com/2025/01/26/2025-will-likely-be-another-brutal-year-of-failed-startups-data-suggests" } },
  nothingLeft: { value: 0.6, text: "60% of startups that fail have no capital left to return to investors.", cite: { label: "TechCrunch citing SimpleClosure, 26 Jan 2025", url: "https://techcrunch.com/2025/01/26/2025-will-likely-be-another-brutal-year-of-failed-startups-data-suggests" } },
}

// ——— ratios ———
export type RatioId = "growth" | "grossMargin" | "lossToRevenue" | "burnMultiple" | "raisedToRevenue" | "yearsToEnd" | "raised"
export const RATIOS: { id: RatioId; label: string; plain: string; better: "higher" | "lower" | null; fmt: "pct" | "x" | "years" | "money" }[] = [
  { id: "growth", label: "Revenue growth", plain: "Revenue in the last year ÷ the year before, minus one.", better: "higher", fmt: "pct" },
  { id: "grossMargin", label: "Gross margin", plain: "What's left of each dollar of revenue after the direct cost of delivering it.", better: "higher", fmt: "pct" },
  { id: "lossToRevenue", label: "Loss per dollar of revenue", plain: "Yearly operating loss (or burn) ÷ yearly revenue. 0 means break-even or better.", better: "lower", fmt: "x" },
  { id: "burnMultiple", label: "Burn multiple", plain: "Yearly loss ÷ revenue added that year. Under 1 means each dollar burned bought more than a dollar of new revenue.", better: "lower", fmt: "x" },
  { id: "raisedToRevenue", label: "Money raised per dollar of revenue", plain: "Total raised before the ending ÷ yearly revenue at the end.", better: "lower", fmt: "x" },
  { id: "yearsToEnd", label: "Years from founding to the ending", plain: "IPO or shutdown year minus founding year.", better: null, fmt: "years" },
  { id: "raised", label: "Total raised", plain: "Everything raised before the ending, in the company's currency.", better: null, fmt: "money" },
]

export function ratio(c: OutcomeCase, id: RatioId): number | null {
  const loss = c.opIncome != null ? Math.max(0, -c.opIncome) : c.burnYear ?? null
  switch (id) {
    case "growth": return c.revenue != null && c.revenuePrev ? c.revenue / c.revenuePrev - 1 : null
    case "grossMargin": return c.revenue && c.cogs != null ? (c.revenue - c.cogs) / c.revenue : null
    case "lossToRevenue": return c.revenue && loss != null ? loss / c.revenue : null
    case "burnMultiple": {
      if (loss == null || c.revenue == null || c.revenuePrev == null) {
        // a burn with revenue too small to have grown much: Fast's "six-figure" year against $120M of burn
        return c.revenue != null && loss != null && c.bound && c.revenuePrev == null ? loss / c.revenue : null
      }
      const added = c.revenue - c.revenuePrev
      return added > 0 ? loss / added : null
    }
    case "raisedToRevenue": return c.raised && c.revenue && c.ccy !== "EUR" ? c.raised / c.revenue : null
    case "yearsToEnd": return c.founded && c.ended ? c.ended - c.founded : null
    case "raised": return c.raised ?? null
  }
}

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export type Spread = { n: number; p25: number; median: number; p75: number; values: { id: string; name: string; v: number }[] }
export function spread(ending: Ending, id: RatioId, cases: OutcomeCase[] = OUTCOMES): Spread {
  const values = cases.filter(c => c.ending === ending && (id !== "raised" || c.ccy !== "EUR"))
    .map(c => ({ id: c.id, name: c.name, v: ratio(c, id) })).filter((x): x is { id: string; name: string; v: number } => x.v != null && isFinite(x.v))
    .sort((a, b) => a.v - b.v)
  const s = values.map(x => x.v)
  return { n: s.length, p25: quantile(s, 0.25), median: quantile(s, 0.5), p75: quantile(s, 0.75), values }
}

export const countBy = (ending: Ending) => OUTCOMES.filter(c => c.ending === ending).length
