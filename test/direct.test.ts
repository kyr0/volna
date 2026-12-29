import { expect, test } from "bun:test"
import { Direct } from "../src/voice/direct"
import { createProviders } from "../vendor/defuss-backplane/src/russian/providers/index"

test("direct speech forwards only the PCM slice and the endpoint's own key", async () => {
  const calls: [string, string | null][] = []
  let samples: number[] = []
  const upstream = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(req) {
      const path = new URL(req.url).pathname
      calls.push([path, req.headers.get("authorization")])
      if (path === "/asr") {
        const form = await req.formData()
        samples = [...new Uint8Array(await (form.get("file") as Blob).arrayBuffer(), 44)]
        return Response.json({ text: "Привет!" })
      }
      if (path === "/chat")
        return new Response('data: {"choices":[{"delta":{"content":"[happy]Привет!"}}]}\n\ndata: [DONE]\n\n')
      return new Response(Uint8Array.of(0, 128, 255, 127), { headers: { "Content-Type": "audio/pcm" } })
    },
  })
  const providers = createProviders({
    OPENAI_API_KEY: "unused",
    ASR_URL: upstream.url.href + "asr",
    ASR_DRIVER: "http",
    LLM_URL: upstream.url.href + "chat",
    LLM_API_KEY: "chat-only",
    TTS_URL: upstream.url.href + "tts",
    TTS_API_KEY: "speech-only",
    TTS_DRIVER: "http",
  })
  const result = Promise.withResolvers<void>()
  const events: string[] = []
  const audio: number[] = []
  const direct = new Direct(
    providers,
    (ev) => {
      events.push(ev.type)
      if (ev.type === "done") result.resolve()
      if (ev.type === "error" || ev.type === "warning") result.reject(new Error(ev.text))
    },
    (id, pcm) => audio.push(id, ...pcm),
    () => result.reject(new Error("lost session")),
  )
  try {
    await direct.ready()
    direct.send({ type: "start", id: 12, teacher: "maxim" })
    direct.send(Int16Array.of(42, 1, -1, 42).subarray(1, 3))
    direct.send({ type: "end", id: 12 })
    await result.promise
    expect(samples).toEqual([1, 0, 255, 255])
    expect(calls).toEqual([
      ["/asr", null],
      ["/chat", "Bearer chat-only"],
      ["/tts", "Bearer speech-only"],
    ])
    expect(audio).toEqual([12, -32768, 32767])
    expect(events).toEqual(["final", "delta", "mood", "done"])
    direct.close()
    await expect(direct.ready()).rejects.toThrow("closed")
  } finally {
    direct.close()
    await upstream.stop(true)
  }
})
