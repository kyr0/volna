import { browser, browserAuth, type Endpoint } from "./config.js"

export const sampleRate = 24_000
export const maxAudio = sampleRate * 2 * 90

function auth(key: string): Record<string, string> {
  return key ? { Authorization: "Bearer " + key } : {}
}

export async function post(name: string, cfg: Endpoint, body: object, signal: AbortSignal) {
  if (!cfg.ready) throw new Error(name + " is not configured.")
  const form = body instanceof FormData
  const response = await fetch(cfg.url, {
    method: "POST",
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.any([signal, AbortSignal.timeout(45_000)]),
    headers: { ...auth(cfg.key), ...(form ? {} : { "Content-Type": "application/json" }) },
    body: form ? body : JSON.stringify(body),
  }).catch(() => {
    signal.throwIfAborted()
    throw new Error(name + " connection failed or timed out.")
  })
  if (!response.ok || !response.body) {
    await response.body?.cancel()
    throw new Error(name + " HTTP " + response.status)
  }
  return response
}

/** One upstream socket per recognition turn or synthesis stream. No cross-turn results. */
export function channel(
  name: string,
  cfg: Endpoint,
  signal: AbortSignal,
  events: {
    open(): void
    receive(data: string | ArrayBuffer): void
    fail(error: Error): void
  },
  eleven = false,
) {
  signal.throwIfAborted()
  if (!cfg.ready) throw new Error(name + " is not configured.")
  const headers = eleven && cfg.key ? { "xi-api-key": cfg.key } : auth(cfg.key)
  // DOM lib declarations hide Bun’s authenticated constructor overload.
  const Client = WebSocket as typeof WebSocket &
    (new (url: string, options: Bun.WebSocketOptions) => WebSocket)
  if (browser && cfg.key && !browserAuth(cfg.url, eleven))
    throw new Error(name + " WebSocket headers require the Bun server.")
  const socket = !browser
    ? new Client(cfg.url.href, { headers })
    : cfg.key && !eleven
      ? new WebSocket(cfg.url.href, ["realtime", "openai-insecure-api-key." + cfg.key])
      : new WebSocket(cfg.url.href)
  socket.binaryType = "arraybuffer"
  let closed = false
  let timer = setTimeout(() => fail("connection timed out"), 12_000)
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    signal.removeEventListener("abort", cancel)
    socket.close()
  }
  function fail(message: string) {
    if (closed) return
    close()
    events.fail(new Error(name + " " + message))
  }
  function cancel() {
    if (closed) return
    close()
    events.fail(new DOMException("Cancelled", "AbortError"))
  }
  signal.addEventListener("abort", cancel, { once: true })
  socket.onopen = () => {
    if (closed) return
    clearTimeout(timer)
    timer = setTimeout(() => fail("stream timed out"), 110_000)
    try {
      events.open()
    } catch {
      fail("initialization failed")
    }
  }
  socket.onmessage = ({ data }) => {
    if (closed) return
    try {
      events.receive(data)
    } catch {
      fail("invalid stream response")
    }
  }
  socket.onclose = () => fail("socket closed before completion")
  socket.onerror = () => fail("connection failed")
  return {
    close,
    fail,
    send(data: object) {
      if (closed) return
      if (socket.bufferedAmount > 1_000_000) return fail("send queue full")
      try {
        socket.send(data instanceof Uint8Array ? data : JSON.stringify(data))
      } catch {
        fail("send failed")
      }
    },
  }
}

/** Do not echo provider response bodies or credentials in browser errors. */
export function parseEvent(raw: string | ArrayBuffer) {
  if (typeof raw !== "string" || raw.length > 2_000_000) throw new Error("Invalid provider event.")
  const data = JSON.parse(raw)
  if (!data || typeof data !== "object" || data.error || data.type === "error")
    throw new Error("Provider error.")
  return data
}
