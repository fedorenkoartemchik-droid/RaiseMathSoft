// Controller for POST /api/exports: the cash-flow workbook and the investor one-pager, built on the server from the
// founder's inputs for Pro users. The browser gets back the sheet layout (it adds the styling with ExcelJS) or the
// finished one-pager HTML; the builders themselves are not in the public JavaScript.
import type { Env } from "../_lib/env"
import type { RequestData } from "../_lib/types"
import { json, limitsUnavailable, tooManyRequests, waitText } from "../_lib/http"
import { exportRules } from "../_lib/limits"
import { checkExportRequest } from "../_lib/export-request"
import { can, planFor } from "../_services/plans"
import { hit } from "../_services/rateLimit"
import { buildModel } from "../../src/lib/model"
import { cashFlowWorkbook } from "../../src/lib/workbook"
import { onePagerBody, onePagerFile, onePagerText } from "../../src/lib/onepager"

const MAX_BODY = 200_000

export const create: PagesFunction<Env, string, RequestData> = async ({ request, env, data }) => {
  if (!data.user) return json({ error: "Sign in to export." }, 401)
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY) return json({ error: "Request too large." }, 413)
  let body: unknown
  try { body = await request.json() } catch { return json({ error: "Bad JSON." }, 400) }
  const checked = checkExportRequest(body)
  if (!checked.ok) return json({ error: checked.error }, 400)
  const { kind, inputs, region, ccy, crowd, extra } = checked.request

  let ok: boolean
  try { ok = can(await planFor(env, data.user.id), kind === "workbook" ? "exports" : "onePager") }
  catch { return json({ error: "Couldn't check your plan right now. Try again in a moment." }, 503, { "Retry-After": "30" }) }
  if (!ok) return json({ error: kind === "workbook" ? "The Excel export is part of Pro." : "The investor one-pager is part of Pro.", code: "upgrade" }, 402)

  const limit = await hit(env.DB, exportRules(data.user.id))
  if (!limit.ok) return limit.reason === "unavailable" ? limitsUnavailable(limit.retryAfter) : tooManyRequests(`That's a lot of exports. Try again in ${waitText(limit.retryAfter)}.`, limit.retryAfter)

  const m = buildModel(inputs, region, ccy, crowd)
  if (kind === "workbook") return json({ sheets: cashFlowWorkbook(m), company: m.name, currency: m.ccyName })
  return json({ body: onePagerBody(m, extra), file: onePagerFile(m, extra), text: onePagerText(m, extra) })
}
