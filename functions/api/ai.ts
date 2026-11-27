// Route: POST /api/ai (Pages routes by file path). Routing only: the controller handles the request.
import { chat } from "../_controllers/ai"

export const onRequestPost = chat
