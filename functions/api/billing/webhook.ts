// Route: POST /api/billing/webhook (Pages routes by file path). Routing only: the controller handles the request.
import { webhook } from "../../_controllers/billing"

export const onRequestPost = webhook
