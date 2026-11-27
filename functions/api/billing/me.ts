// Route: GET /api/billing/me (Pages routes by file path). Routing only: the controller handles the request.
import { me } from "../../_controllers/billing"

export const onRequestGet = me
