import { expect, test } from "bun:test"
import { configure } from "../vendor/defuss-backplane/src/russian/providers/config"
import { createProviders, type Message } from "../vendor/defuss-backplane/src/russian/providers/index"
import { session } from "../vendor/defuss-backplane/src/russian/session"

test("teacher choices preserve a local provider voice and use separate ElevenLabs voice paths", () => {
  const local = configure({ TTS_DRIVER: "ws", TTS_URL: "ws://localhost:9500/tts", TTS_VOICE: "sole" })
  expect(local.maxim.voice).toBe("sole")
  const config = configure({ TTS_DRIVER: "elevenlabs", TTS_VOICE: "anna", TTS_VOICE_MAXIM: "teacher/b" })
  expect(config.tts.url.pathname).toEndWith("/anna/stream-input")
  expect(config.maxim.url.pathname).toEndWith("/teacher%2Fb/stream-input")
  expect(configure({}).maxim.voice).not.toBe(configure({}).tts.voice)
})

test("teacher determines live speech, role-play name and chat voice while preserving history", async () => {
  const voices: string[] = []
  const chats: Message[][] = []
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(req) {
      const body = (await req.json()) as { messages?: Message[]; voice: string }
      if (body.messages) {
        chats.push(body.messages)
        return new Response(
          'data: {"choices":[{"delta":{"content":"[happy]Привет!"}}]}\n\ndata: [DONE]\n\n',
          { headers: { "Content-Type": "text/event-stream" } },
        )
      }
      voices.push(body.voice)
      return new Response(Uint8Array.of(0, 0), { headers: { "Content-Type": "audio/pcm" } })
    },
  })
  const providers = createProviders({
    LLM_URL: server.url.href,
    TTS_DRIVER: "http",
    TTS_URL: server.url.href,
    TTS_VOICE: "a",
    TTS_VOICE_MAXIM: "m",
  })
  let done = Promise.withResolvers<void>()
  const connection = session(providers, (_, out) => {
    if (out instanceof Uint8Array) return
    if (out.type === "done") done.resolve()
    if (out.type === "error" || out.type === "warning") done.reject(new Error(out.text))
  })
  const send = (request: object) => {
    done = Promise.withResolvers<void>()
    connection.receive(JSON.stringify(request))
    return done.promise
  }
  try {
    await send({ id: 1, type: "speak", lang: "ru", text: "Привет!", teacher: "maxim" })
    await send({ id: 2, type: "speak", lang: "ru", text: "Привет!", teacher: "invalid voice" })
    await send({ id: 3, type: "chat", text: "Начнём.", teacher: "maxim", scene: "hello" })
    await send({ id: 4, type: "chat", text: "Привет!" })
    expect(voices).toEqual(["m", "a", "m", "a"])
    expect(chats[0][0].content).toContain("Maxim")
    expect(chats[0][0].content).toContain("Привет, я Максим!")
    expect(chats[0][0].content).not.toMatch(/Аня|Anya/)
    expect(chats[1][0].content).toContain("Anya")
    expect(chats[1][1]).toEqual({ role: "user", content: "Начнём." })
    expect(chats[1][2]).toEqual({ role: "assistant", content: "Привет!" })
  } finally {
    connection.stop()
    await server.stop(true)
  }
})

test("incremental WebSocket input also receives the selected tutor voice", async () => {
  const voices: string[] = []
  const upstream = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(req, server) {
      if (!server.upgrade(req)) return new Response(null, { status: 426 })
    },
    websocket: {
      message(socket, data) {
        const msg = JSON.parse(data.toString())
        if (msg.type === "start") voices.push(msg.voice)
        if (msg.type === "end") {
          socket.send(Uint8Array.of(3, 0))
          socket.send('{"type":"done"}')
        }
      },
    },
  })
  try {
    const providers = createProviders({
      TTS_DRIVER: "ws",
      TTS_URL: upstream.url.href.replace("http:", "ws:"),
      TTS_VOICE: "voice1",
      TTS_VOICE_MAXIM: "voice2",
    })
    const speech = async function* () {
      yield "При"
      yield "вет!"
    }
    for (const teacher of ["maxim", "anya"] as const) {
      for await (const part of providers.ttsStream!(speech(), "ru", new AbortController().signal, teacher))
        expect([...part]).toEqual([3, 0])
    }
    expect(voices).toEqual(["voice2", "voice1"])
  } finally {
    await upstream.stop(true)
  }
})
