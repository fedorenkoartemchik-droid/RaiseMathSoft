// Route: POST, GET and DELETE /api/session (sign in, check, sign out). Routing only: the controller handles the request.
import { create, destroy, show } from "../_controllers/session"

export const onRequestPost = create
export const onRequestGet = show
export const onRequestDelete = destroy
