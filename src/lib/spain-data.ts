// The Spanish company benchmarks (SABI aggregates by sector, cohort and age) are a licensed dataset and are not part of
// the public code. The live site loads the real file from the private repository. This stand-in keeps the same shape
// so the code builds and runs: every sector has its label and no rows, so the benchmark screens show nothing.
import type { SpainSectorId, SpainSector } from "./spain-types"

const empty = (label: string, cnae: string): SpainSector =>
  ({ label, cnae, companies: 0, raisedCompanies: 0, raisedMedian: null, raised: [], bootstrapped: [], all: [] })

export const SPAIN_SECTORS: Record<SpainSectorId, SpainSector> = {
  all: empty("All tech", "CNAE 62, 63, 72"),
  software: empty("Software", "CNAE 6201: software development"),
  itservices: empty("IT services", "CNAE 6202, 6203, 6209: IT consulting and services"),
  platforms: empty("Online platforms and data", "CNAE 63: web portals, data processing, hosting"),
  biotech: empty("Biotech R&D", "CNAE 7211: biotech research"),
  engineering: empty("Engineering and science R&D", "CNAE 7219, 7220: deeptech, hardware, energy research"),
}
