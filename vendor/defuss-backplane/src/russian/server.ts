import { join } from "node:path"
import { session } from "./session.js"
import type { Providers } from "./providers/index.js"
import { openReviews } from "./reviews.js"
import { chatWords, requestedWords } from "./chat-words.js"

type Options = { port: number; root: string; publicDir: string; providers: Providers }
export function startServer({ port, root, publicDir, providers }: Options) {
  const reviews = openReviews(root)
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "microphone=(self), camera=()",
    "Content-Security-Policy":
      "default-src 'self'; connect-src 'self' blob: https://huggingface.co https://*.hf.co ws://localhost:* ws://127.0.0.1:*; script-src 'self' blob: 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'",
  }
  const json = (data: unknown, status = 200) =>
    Response.json(data, { status, headers: { ...headers, "cache-control": "no-store" } })
  const server = Bun.serve<{ session?: ReturnType<typeof session> }>({
    hostname: "127.0.0.1",
    port,
    maxRequestBodySize: 4096,
    async fetch(req, server) {
      const url = new URL(req.url)
      const host = req.headers.get("host")
      if (host !== "localhost:" + server.port && host !== "127.0.0.1:" + server.port)
        return json({ error: "Host refused" }, 403)
      const path = url.pathname
      if (path === "/voice" || req.method !== "GET") {
        if (req.headers.get("origin") !== "http://" + host) return json({ error: "Origin refused" }, 403)
      }
      if (path === "/voice") {
        if (server.upgrade(req, { data: {} })) return
        return json({ error: "WebSocket required" }, 426)
      }
      if (req.method === "POST" && path === "/api/words") {
        if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
          return json({ error: "JSON required" }, 415)
        const words = requestedWords(await req.json().catch(() => null))
        if (!words) return json({ error: "Expected 1 to 16 lowercase Russian words" }, 400)
        server.timeout(req, 50)
        const cards = await chatWords(words, reviews, providers, req.signal)
        return cards ? json({ cards }) : json({ error: "Could not translate words" }, 502)
      }
      if (req.method === "POST" && path === "/api/reviews") {
        try {
          if (!req.headers.get("content-type")?.startsWith("application/json"))
            return json({ error: "JSON required" }, 415)
          const body = (await req.json()) as {
            id: string
            rating: "again" | "hard" | "good" | "easy"
            reps: number
            action: string
          }
          if (body.action === "save") {
            await reviews.save(body.id)
            return json({ ok: true })
          }
          if (
            body.action !== "grade" ||
            !["again", "hard", "good", "easy"].includes(body.rating) ||
            !Number.isSafeInteger(body.reps)
          )
            return json({ error: "Invalid rating" }, 400)
          return json(await reviews.grade(body.id, body.rating, body.reps))
        } catch (error) {
          if (error instanceof Error && error.message === "conflict")
            return json({ error: "Review changed in another tab" }, 409)
          if (error instanceof TypeError && error.message === "Unknown phrase")
            return json({ error: "Invalid card" }, 400)
          if (error instanceof TypeError || error instanceof SyntaxError)
            return json({ error: "Invalid review" }, 400)
          return json({ error: "Could not persist review" }, 500)
        }
      }
      if (req.method !== "GET") return json({ error: "Method not allowed" }, 405)
      if (path === "/api/state") return json({ providers: providers.status, ...(await reviews.state()) })
      if (path !== "/" && (!/^\/[a-zA-Z0-9._/-]+$/.test(path) || path.includes("..") || path.includes("/.")))
        return json({ error: "Invalid path" }, 400)
      const file = Bun.file(join(publicDir, path === "/" ? "index.html" : path))
      if (!(await file.exists())) return json({ error: "Not found" }, 404)
      return new Response(file, { headers: { ...headers, "cache-control": "no-cache" } })
    },
    error() {
      return json({ error: "Server error" }, 500)
    },
    websocket: {
      idleTimeout: 0,
      maxPayloadLength: 64 * 1024,
      backpressureLimit: 4 * 1024 * 1024,
      closeOnBackpressureLimit: true,
      open(ws) {
        ws.data.session = session(providers, (id, msg) => {
          if (msg instanceof Uint8Array) {
            for (let pos = 0; pos < msg.length; pos += 16384) {
              const part = msg.subarray(pos, pos + 16384)
              const tagged = Buffer.allocUnsafe(4 + part.length)
              tagged.writeUInt32LE(id)
              tagged.set(part, 4)
              ws.sendBinary(tagged)
            }
          } else ws.sendText(JSON.stringify({ id, ...msg }))
        })
      },
      message(ws, data) {
        ws.data.session!.receive(data)
      },
      close(ws) {
        ws.data.session?.stop()
      },
    },
  })
  return {
    port: server.port!,
    async close() {
      await server.stop(true)
      await reviews.close()
    },
  }
}
