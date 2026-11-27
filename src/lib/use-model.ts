// The model as a React hook: rebuilt only when the inputs change. Kept apart from model.ts so the server can import the
// model (functions/_controllers/exports.ts) without React.
import { useMemo } from "react"
import { buildModel, type Inputs } from "./model"
import type { Region } from "./format"

export function useModel(x: Inputs, region: Region, ccy: string, crowd = false) {
  return useMemo(() => buildModel(x, region, ccy, crowd), [x, region, ccy, crowd])
}
