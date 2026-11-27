// Types for the Spanish company benchmarks, shared by the site (src/lib/spain.ts) and the server (src/lib/spain-data.ts).
export type SpainRow = { age: number; n: number; staff: number | null; profitable: number; ebitda: number[]; revenue?: number[]; nRev?: number }
export type SpainCohort = "raised" | "bootstrapped" | "all"
export type SpainSectorId = "all" | "software" | "itservices" | "platforms" | "biotech" | "engineering"
export type SpainSector = { label: string; cnae: string; companies: number; raisedCompanies: number; raisedMedian: number | null } & Record<SpainCohort, SpainRow[]>

/** Every sector's rows: what GET /api/benchmarks returns to Pro users. */
export type SpainData = Record<SpainSectorId, SpainSector>
