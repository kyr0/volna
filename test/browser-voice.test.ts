import { expect, test } from "bun:test"
import { Direct } from "../src/voice/direct"
import type { Update } from "../src/voice/link"
import { createProviders, type Message } from "../vendor/defuss-backplane/src/russian/providers/index"

test("browser transcripts speculate before VAD ends and emit moods without calling configured TTS", async () => {
  const calls: string[] = []
  const prompts: string[][] = []
  const draft = Promise.withResolvers<void>()
  const upstream = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(req) {
      const path = new URL(req.url).pathname
      calls.push(path)
      if (path !== "/chat") return new Response(null, { status: 400 })
      const { messages } = (await req.json()) as { messages: Message[] }
      prompts.push(messages.filter((m) => m.role === "user").map((m) => m.content))
      draft.resolve()
      return new Response('data: {"choices":[{"delta":{"content":"[happy]Привет!"}}]}\n\ndata: [DONE]\n\n')
    },
  })
  const providers = createProviders({
    LLM_URL: upstream.url.href + "chat",
    TTS_URL: upstream.url.href + "tts",
    TTS_DRIVER: "http",
  })
  const events: Update[] = []
  let done = Promise.withResolvers<void>()
  const client = new Direct(
    providers,
    (event) => {
      events.push(event)
      if (event.type === "done") done.resolve()
      if (event.type === "error" || event.type === "warning") done.reject(new Error(event.text))
    },
    () => done.reject(new Error("Unexpected audio")),
    () => done.reject(new Error("Closed")),
  )
  function transcript(id: number, text: string, final: boolean, language = "de") {
    client.send({ type: "transcript", id, text, language, final })
  }
  try {
    expect(providers.status.asrReady).toBeFalse()
    expect(providers.status.ttsReady).toBeTrue()
    const flags = { browserASR: true, browserTTS: true, lang: "en" }
    client.send({ type: "start", id: 1, ...flags })
    transcript(1, "Guten Tag", false)
    await draft.promise
    expect(events.map((ev) => ev.type)).toEqual(["partial"])
    transcript(1, "Guten Tag", true)
    transcript(1, "Late final", true, "en")
    await done.promise
    expect(events.map((ev) => ev.type)).toEqual(["partial", "final", "mood", "delta", "done"])
    expect(events.find((ev) => ev.type === "mood")?.mood).toBe("happy")
    expect(events.find((ev) => ev.type === "delta")?.text).toBe("Привет!")

    done = Promise.withResolvers<void>()
    client.send({ type: "chat", id: 2, text: "Hello", browserTTS: true })
    await done.promise
    expect(prompts).toEqual([["Guten Tag"], ["Guten Tag", "Hello"]])
    expect(calls).toEqual(["/chat", "/chat"])

    done = Promise.withResolvers<void>()
    client.send({ type: "start", id: 3, ...flags })
    client.send({ type: "cancel", id: 3 })
    transcript(3, "Cancelled", true)
    client.send({ type: "start", id: 4, ...flags })
    transcript(3, "Stale", true)
    transcript(4, "Как дела?", true, "ru")
    await done.promise
    expect(prompts.at(-1)).toEqual(["Guten Tag", "Hello", "Как дела?"])
    expect(events.filter((ev) => ev.type === "final")).toHaveLength(3)
    expect(calls).toEqual(["/chat", "/chat", "/chat"])
  } finally {
    client.close()
    await upstream.stop(true)
  }
}, 15000)

test("invalid transcript packets terminate only the current browser input", () => {
  const invalid = [{ language: "fr" }, { text: "x".repeat(2001) }, { text: 10 }, { final: "false" }]
  const errors: string[] = []
  const client = new Direct(
    createProviders({ LLM_URL: "http://127.0.0.1:1/chat" }),
    (event) => errors.push(event.text),
    () => {},
    () => {},
  )
  for (const [index, fields] of invalid.entries()) {
    const id = index + 1
    client.send({ type: "start", id, browserASR: true })
    client.send({ type: "transcript", id, text: "Hello", language: "en", final: false, ...fields })
  }
  expect(errors).toEqual(invalid.map(() => "Invalid transcript."))
  client.close()
})
