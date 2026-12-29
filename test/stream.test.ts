import { expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { createProviders } from "../vendor/defuss-backplane/src/russian/providers/index.js"
import { startServer } from "../vendor/defuss-backplane/src/russian/server.js"

type Packet = { type: string; id: number; text?: string; mood?: string; bytes?: number[] }
type Link = { path: string; text: string; sent: boolean }
type Script = { heard: string; draft?: string }

async function exercise(
  script: Script,
  check: (fixture: {
    start: () => void
    send: (msg: object) => void
    packets: Packet[]
    prompts: string[]
    spoken: string[]
    upstreamClosed: string[]
    resume: (remaining: string) => void
    waitFor: (event: string, predicate: () => boolean) => Promise<void>
  }) => Promise<void>,
) {
  mkdirSync("tmp", { recursive: true })
  const dir = mkdtempSync("tmp/volna-stream-")
  const publicDir = join(dir, "public")
  mkdirSync(publicDir)
  writeFileSync(join(publicDir, "index.html"), "<!doctype html><title>Loopback</title>")
  const packets: Packet[] = []
  const prompts: string[] = [],
    spoken: string[] = [],
    upstreamClosed: string[] = []
  const completions: ReadableStreamDefaultController<Uint8Array>[] = []
  function delta(c: ReadableStreamDefaultController<Uint8Array>, text: string) {
    c.enqueue(Buffer.from("data: " + JSON.stringify({ choices: [{ delta: { content: text } }] }) + "\n\n"))
  }
  function finish(c: ReadableStreamDefaultController<Uint8Array>, text: string) {
    if (text) delta(c, text)
    c.enqueue(Buffer.from("data: [DONE]\n\n"))
    c.close()
  }
  const upstream = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(req, server) {
      const path = new URL(req.url).pathname
      if (path === "/asr" || path === "/tts") {
        if (server.upgrade(req, { data: { path, text: "", sent: false } })) return
        return new Response("Upgrade required", { status: 426 })
      }
      const { messages } = (await req.json()) as { messages: { role: string; content: string }[] }
      prompts.push(messages.filter((msg) => msg.role === "user").at(-1)?.content ?? "")
      const first = prompts.length === 1
      return new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            completions.push(controller)
            if (first) {
              // Keep the first LLM response open regardless of how fast the test machine runs.
              delta(controller, "[ha")
              delta(controller, "ppy]При")
            } else finish(controller, "[encouraging]Отлично!")
          },
        }),
        { headers: { "content-type": "text/event-stream" } },
      )
    },
    websocket: {
      data: {} as Link,
      message(peer, data) {
        const link = peer.data
        if (link.path === "/asr") {
          if (typeof data !== "string" && !link.sent) {
            link.sent = true
            peer.send(JSON.stringify({ type: "partial", text: script.draft || script.heard }))
          } else if (typeof data === "string" && JSON.parse(data).type === "end") {
            peer.send(JSON.stringify({ type: "final", text: script.heard }))
          }
          return
        }
        const msg = JSON.parse(data.toString())
        if (msg.type === "text") {
          link.text += msg.text
          // The rest of the first word only becomes available when the first token reaches TTS.
          if (link.text === "При") delta(completions[0]!, "вет! ")
          if (!link.sent && /[!?]/.test(link.text)) {
            link.sent = true
            spoken.push(link.text)
            const marker = link.text.includes("Отлично") ? 33 : link.text.includes("Как") ? 22 : 11
            peer.send(Buffer.from([marker, 0, marker, 0]))
          }
        }
        if (msg.type === "end") {
          peer.send(JSON.stringify({ type: "done" }))
        }
      },
      close(peer) {
        if (peer.data.path === "/tts") upstreamClosed.push(peer.data.text)
      },
    },
  })
  const local = "127.0.0.1:" + upstream.port
  const providers = createProviders({
    ASR_DRIVER: "ws",
    ASR_URL: "ws://" + local + "/asr",
    LLM_URL: "http://" + local + "/v1/chat/completions",
    TTS_DRIVER: "ws",
    TTS_URL: "ws://" + local + "/tts",
  })
  const app = startServer({ port: 0, root: join(dir, "data"), publicDir, providers })
  const host = "127.0.0.1:" + app.port
  const Client = WebSocket as typeof WebSocket & (new (url: string, opts: Bun.WebSocketOptions) => WebSocket)
  const ws = new Client("ws://" + host + "/voice", { headers: { Origin: "http://" + host } })
  ws.binaryType = "arraybuffer"
  ws.onmessage = ({ data }) => {
    if (typeof data === "string") packets.push(JSON.parse(data))
    else
      packets.push({
        type: "pcm",
        id: new DataView(data).getUint32(0, true),
        bytes: [...new Uint8Array(data, 4)],
      })
  }
  const send = (msg: object) => ws.send(JSON.stringify(msg))
  async function waitFor(event: string, predicate: () => boolean) {
    const until = performance.now() + 3000
    while (!predicate()) {
      if (packets.some((p) => p.type === "error") || ws.readyState > 1 || performance.now() > until)
        throw new Error(
          "Missing " + event + " " + JSON.stringify({ packets, prompts, spoken, upstreamClosed }),
        )
      await Bun.sleep(4)
    }
  }
  try {
    await waitFor("browser connection", () => ws.readyState === 1)
    await check({
      start() {
        send({ type: "start", id: 1, lang: "en" })
        ws.send(new Uint8Array(9600))
      },
      send,
      packets,
      prompts,
      spoken,
      upstreamClosed,
      waitFor,
      resume: (text) => finish(completions[0]!, text),
    })
    expect(packets.filter((p) => p.type === "error")).toEqual([])
  } finally {
    ws.close()
    await app.close()
    await upstream.stop(true)
    rmSync(dir, { recursive: true, force: true })
  }
}

test("ASR → speculative LLM → speech overlaps in all stages, then releases mood and PCM in order", async () => {
  await exercise({ heard: "Доброе утро" }, async (f) => {
    f.start()
    await f.waitFor("first synthesis before ASR end and chat completion", () => f.spoken.length > 0)
    expect(f.prompts[0]).toContain("Доброе утро")
    expect(f.spoken[0]?.trim()).toBe("Привет!")
    expect(f.packets.some((p) => p.type === "pcm")).toBeFalse()
    f.send({ type: "end", id: 1 })
    await f.waitFor("first PCM while LLM is open", () => f.packets.some((p) => p.type === "pcm"))
    f.resume("[curious]Как ты?")
    await f.waitFor("speech completion", () => f.packets.some((p) => p.type === "done"))
    expect(f.prompts).toHaveLength(1)
    expect(
      f.packets.flatMap((p) => {
        if (p.type === "pcm") return ["pcm " + p.bytes?.[0]]
        if (p.type === "mood") return [p.mood]
        return ["partial", "final", "done"].includes(p.type) ? [p.type] : []
      }),
    ).toEqual(["partial", "final", "happy", "pcm 11", "curious", "pcm 22", "done"])
    expect(f.spoken.map((s) => s.trim())).toEqual(["Привет!", "Как ты?"])
  })
}, 15000)

test("corrected ASR final cancels the draft and discards its pending audio", async () => {
  await exercise({ draft: "Хочу чай", heard: "Хочу кофе" }, async (f) => {
    f.start()
    await f.waitFor("speculative audio", () => f.spoken.length === 1)
    f.send({ type: "end", id: 1 })
    await f.waitFor("replacement speech", () => f.packets.some((p) => p.type === "done"))
    await f.waitFor("draft cancellation", () => f.upstreamClosed.some((t) => t.includes("Привет")))
    expect(f.prompts[0]).toContain("Хочу чай")
    expect(f.prompts.at(-1)).toContain("Хочу кофе")
    expect(f.packets.filter((p) => p.type === "pcm").map((p) => p.bytes?.[0])).toEqual([33])
    expect(f.packets.filter((p) => p.type === "mood").map((p) => p.mood)).toEqual(["encouraging"])
  })
}, 15000)

test("punch-in interrupts open upstream speech and tags subsequent audio with the new turn", async () => {
  await exercise({ heard: "" }, async (f) => {
    f.send({ type: "chat", id: 2, text: "Добрый день", lang: "en" })
    await f.waitFor("active speech", () => f.packets.some((p) => p.type === "pcm" && p.id === 2))
    const cut = f.packets.length
    f.send({ type: "cancel", id: 2 })
    f.send({ type: "chat", id: 3, text: "Другой вопрос", lang: "de" })
    await f.waitFor("interrupted TTS closed", () => f.upstreamClosed.some((t) => t.includes("Привет")))
    await f.waitFor("second reply", () => f.packets.some((p) => p.type === "done" && p.id === 3))
    expect(
      f.packets
        .slice(cut)
        .filter((p) => ["pcm", "mood", "delta"].includes(p.type))
        .every((p) => p.id === 3),
    ).toBeTrue()
    expect(f.packets.filter((p) => p.type === "pcm").map((p) => [p.id, p.bytes?.[0]])).toEqual([
      [2, 11],
      [3, 33],
    ])
  })
}, 15000)
