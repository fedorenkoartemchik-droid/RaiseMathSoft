// Route: POST /api/billing/redeem (Pages routes by file path). Routing only: the controller handles the request.
import { redeem } from "../../_controllers/billing"

export const onRequestPost = redeem
