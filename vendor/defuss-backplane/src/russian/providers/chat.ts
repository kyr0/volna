import type { Message } from "./index.js"
import type { Endpoint } from "./config.js"
import { post, parseEvent } from "./transport.js"

export async function* completion(cfg: Endpoint, messages: Message[], signal: AbortSignal) {
  const response = await post("LLM", cfg, { model: cfg.model, messages, stream: true }, signal)
  const decoder = new TextDecoder()
  let buffer = "",
    count = 0,
    finished = false
  for await (const chunk of response.body!) {
    signal.throwIfAborted()
    buffer += decoder.decode(chunk, { stream: true })
    if (buffer.length > 1_000_000) throw new Error("LLM event too large.")
    // Parse SSE event boundaries after UTF-8 decoding. Both may straddle network packets.
    for (;;) {
      const match = /\r?\n\r?\n/.exec(buffer)
      if (!match) break
      const data = buffer
        .slice(0, match.index)
        .split(/\r?\n/)
        .filter((s) => s.startsWith("data:"))
        .map((s) => s.slice(5).trimStart())
        .join("\n")
      buffer = buffer.slice(match.index + match[0].length)
      if (!data) continue
      if (data.trim() === "[DONE]") return
      let choice
      try {
        choice = parseEvent(data).choices?.[0]
      } catch {
        throw new Error("LLM stream error.")
      }
      const text = choice?.delta?.content
      if (typeof text === "string" && text) {
        count += text.length
        if (count > 12_000) throw new Error("LLM reply too long.")
        yield text
      }
      if (choice?.finish_reason) finished = true
    }
  }
  if (!finished) throw new Error("Incomplete LLM stream.")
}
