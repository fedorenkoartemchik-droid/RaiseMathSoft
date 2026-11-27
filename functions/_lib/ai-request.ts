// Checks and rebuilds the body of POST /api/ai before it goes to Anthropic.
// The browser builds the prompts (tools run there), so the server can't know the exact text, but it can make sure the
// request is the shape Raise Maths sends and nothing more: plain user/assistant turns, text, a few deck images, custom
// tools and their results. Everything else is refused (other block types, Anthropic's server tools such as web search,
// documents, extra fields such as cache_control). Each block is rebuilt from the fields we allow, so unknown fields
// never reach Anthropic. This stops /api/ai being used as a general-purpose Claude relay on our key.

export const AI_LIMITS = {
  messages: 40,             // turns kept (the newest); Bob's longest tool loop is well under this
  blocksPerMessage: 24,
  images: 8,                // a scanned deck sends its first 8 pages
  imageBase64Chars: 1_000_000,  // ~750 KB per image; a deck page at the importer's settings is ~150-400 KB
  textChars: 300_000,       // all text in the request together (prompts, pasted decks, tool results)
  tools: 10,
  toolDescription: 2_000,
  toolSchemaChars: 8_000,
  idChars: 128,
} as const

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])
const TOOL_NAME = /^[A-Za-z0-9_-]{1,64}$/

type Text = { type: "text"; text: string }
type Image = { type: "image"; source: { type: "base64"; media_type: string; data: string } }
type ToolUse = { type: "tool_use"; id: string; name: string; input: Record<string, unknown> }
type ToolResult = { type: "tool_result"; tool_use_id: string; content: string | Text[]; is_error?: boolean }
export type Block = Text | Image | ToolUse | ToolResult
export type Message = { role: "user" | "assistant"; content: string | Block[] }
export type ToolDef = { name: string; description: string; input_schema: Record<string, unknown> }
export type AIRequest = { messages: Message[]; tools?: ToolDef[] }
export type Checked = { ok: true; request: AIRequest } | { ok: false; error: string }

class Refused extends Error {}
function refuse(why: string): never { throw new Refused(why) }
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

/** Validates and rebuilds an /api/ai body. Never throws. */
export function checkAIRequest(body: unknown): Checked {
  try {
    if (!isObj(body)) refuse("Bad request.")
    const b = body as Record<string, unknown>
    if (!Array.isArray(b.messages) || !b.messages.length) refuse("No messages.")
    const budget = { text: 0, images: 0 }
    const messages = (b.messages as unknown[]).slice(-AI_LIMITS.messages).map(m => message(m, budget))
    if (messages[0].role !== "user") refuse("The first message must come from the user.")
    let tools: ToolDef[] | undefined
    if (b.tools !== undefined) {
      if (!Array.isArray(b.tools)) refuse("Bad tools.")
      if ((b.tools as unknown[]).length > AI_LIMITS.tools) refuse(`At most ${AI_LIMITS.tools} tools.`)
      tools = (b.tools as unknown[]).map(tool)
      if (!tools.length) tools = undefined
    }
    return { ok: true, request: tools ? { messages, tools } : { messages } }
  } catch (e) {
    if (e instanceof Refused) return { ok: false, error: e.message }
    return { ok: false, error: "Bad request." }
  }
}

function text(s: unknown, budget: { text: number }): string {
  if (typeof s !== "string") refuse("Text must be a string.")
  budget.text += (s as string).length
  if (budget.text > AI_LIMITS.textChars) refuse("Request too long.")
  return s as string
}

function message(m: unknown, budget: { text: number; images: number }): Message {
  if (!isObj(m) || (m.role !== "user" && m.role !== "assistant")) refuse("Messages must be user or assistant turns.")
  const role = (m as { role: "user" | "assistant" }).role
  const c = (m as Record<string, unknown>).content
  if (typeof c === "string") return { role, content: text(c, budget) }
  if (!Array.isArray(c) || !c.length) refuse("Empty message.")
  if ((c as unknown[]).length > AI_LIMITS.blocksPerMessage) refuse("Too many parts in one message.")
  return { role, content: (c as unknown[]).map(x => block(x, role, budget)) }
}

function block(x: unknown, role: "user" | "assistant", budget: { text: number; images: number }): Block {
  if (!isObj(x)) refuse("Bad message part.")
  switch (x.type) {
    case "text":
      return { type: "text", text: text(x.text, budget) }
    case "image": {
      if (role !== "user") refuse("Only the user can send images.")
      const s = x.source
      if (!isObj(s) || s.type !== "base64" || typeof s.media_type !== "string" || !IMAGE_TYPES.has(s.media_type) || typeof s.data !== "string") refuse("Images must be base64 JPEG, PNG, WebP or GIF.")
      const src = s as { media_type: string; data: string }
      if (++budget.images > AI_LIMITS.images) refuse(`At most ${AI_LIMITS.images} images.`)
      if (src.data.length > AI_LIMITS.imageBase64Chars) refuse("An image is too large.")
      return { type: "image", source: { type: "base64", media_type: src.media_type, data: src.data } }
    }
    case "tool_use": {
      if (role !== "assistant") refuse("Tool calls come from the assistant.")
      if (typeof x.id !== "string" || x.id.length > AI_LIMITS.idChars || typeof x.name !== "string" || !TOOL_NAME.test(x.name) || !isObj(x.input)) refuse("Bad tool call.")
      budget.text += JSON.stringify(x.input).length
      if (budget.text > AI_LIMITS.textChars) refuse("Request too long.")
      return { type: "tool_use", id: x.id as string, name: x.name as string, input: x.input as Record<string, unknown> }
    }
    case "tool_result": {
      if (role !== "user") refuse("Tool results come from the user.")
      if (typeof x.tool_use_id !== "string" || x.tool_use_id.length > AI_LIMITS.idChars) refuse("Bad tool result.")
      const content = typeof x.content === "string" ? text(x.content, budget)
        : Array.isArray(x.content) ? (x.content as unknown[]).map(p => { if (!isObj(p) || p.type !== "text") refuse("Tool results carry text only."); return { type: "text" as const, text: text((p as Record<string, unknown>).text, budget) } })
        : refuse("Bad tool result.")
      return { type: "tool_result", tool_use_id: x.tool_use_id as string, content, ...(x.is_error === true ? { is_error: true } : {}) }
    }
    default:
      return refuse("That kind of message part isn't allowed.")
  }
}

function tool(t: unknown): ToolDef {
  // custom tools only: a `type` field would select one of Anthropic's server tools (web search, code execution...)
  if (!isObj(t) || "type" in t) refuse("Only the app's own tools are allowed.")
  const d = t as Record<string, unknown>
  if (typeof d.name !== "string" || !TOOL_NAME.test(d.name)) refuse("Bad tool name.")
  if (typeof d.description !== "string" || d.description.length > AI_LIMITS.toolDescription) refuse("Bad tool description.")
  if (!isObj(d.input_schema) || d.input_schema.type !== "object" || JSON.stringify(d.input_schema).length > AI_LIMITS.toolSchemaChars) refuse("Bad tool schema.")
  return { name: d.name as string, description: d.description as string, input_schema: d.input_schema as Record<string, unknown> }
}
