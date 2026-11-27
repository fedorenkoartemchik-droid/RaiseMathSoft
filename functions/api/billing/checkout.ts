// Route: POST /api/billing/checkout (Pages routes by file path). Routing only: the controller handles the request.
import { checkout } from "../../_controllers/billing"

export const onRequestPost = checkout
