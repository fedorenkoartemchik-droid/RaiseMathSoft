// Route: POST /api/exports (Pages routes by file path). Routing only: the controller handles the request.
import { create } from "../_controllers/exports"

export const onRequestPost = create
