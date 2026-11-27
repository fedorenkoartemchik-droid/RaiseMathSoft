// Route: DELETE /api/account (Pages routes by file path). Routing only: the controller handles the request.
import { remove } from "../_controllers/account"

export const onRequestDelete = remove
