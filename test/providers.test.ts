import { afterEach, expect, test } from "bun:test"
import { createProviders } from "../vendor/defuss-backplane/src/russian/providers/index.js"

const local: Bun.Server<unknown>[] = []
afterEach(async () => {
  await Promise.all(local.splice(0).map((server) => server.stop(true)))
})
const signal = () => new AbortController().signal
const frame = (type: string, attrs: object = {}) => JSON.stringify({ type, ...attrs })
const collect = async <T>(source: AsyncIterable<T>) => {
  const values: T[] = []
  for await (const value of source) values.push(value)
  return values
}

function http(fetch: (request: Request) => Promise<Response> | Response) {
  const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch })
  local.push(server)
  return server.url.href
}

function ws(
  message: (client: Bun.ServerWebSocket<unknown>, data: string | Buffer) => void,
  close?: () => void,
) {
  const requests: Request[] = []
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(req, server) {
      requests.push(req)
      if (!server.upgrade(req, { data: {} })) return new Response("Expected WebSocket", { status: 400 })
    },
    websocket: { message, close },
  })
  local.push(server)
  return { url: server.url.href.replace(/^http/, "ws"), requests }
}

test("unconfigured providers are inert and bad endpoints fail at startup", () => {
  expect(createProviders({}).status.ready).toBeFalse()
  expect(createProviders({ OPENAI_API_KEY: "local-test" }).status.ready).toBeTrue()
  expect(() => createProviders({ ASR_DRIVER: "ws" })).toThrow("ASR_URL")
  expect(() => createProviders({ TTS_DRIVER: "missing" })).toThrow("TTS_DRIVER")
  expect(() => createProviders({ LLM_URL: "https://key:secret@localhost" })).toThrow("LLM_URL")
  expect(() => createProviders({ TTS_DRIVER: "elevenlabs" })).toThrow("TTS_VOICE")
  expect(() => createProviders({}).asr({ partial() {}, final() {}, error() {} }, signal())).toThrow(
    "configured",
  )
})

test("Russian realtime ASR streams live hypotheses before manual commit, then final correction", async () => {
  const frames: string[] = []
  const prefix = "conversation.item.input_audio_transcription."
  const service = ws((client, data) => {
    frames.push(data.toString())
    const req = JSON.parse(data.toString())
    if (req.type === "session.update") client.send(frame("session.updated"))
    if (req.type === "input_audio_buffer.append") {
      client.send(frame(prefix + "delta", { item_id: "one", delta: "При" }))
      client.send(frame(prefix + "delta", { item_id: "one", delta: "вет" }))
    }
    if (req.type === "input_audio_buffer.commit") {
      client.send(frame("input_audio_buffer.committed", { item_id: "one" }))
      client.send(frame(prefix + "completed", { item_id: "one", transcript: "Привет!" }))
    }
  })
  const api = createProviders({ ASR_URL: service.url, ASR_API_KEY: "ru-test" })
  const first = Promise.withResolvers<string>()
  const final = Promise.withResolvers<string>()
  const reader = api.asr(
    {
      partial(text) {
        if (text.length > 3) first.resolve(text)
      },
      final: final.resolve,
      error: final.reject,
    },
    signal(),
  )
  const samples = Uint8Array.of(11, 22)
  reader.write(samples)
  samples.fill(0)
  expect(await first.promise).toBe("Привет")
  expect(frames).toHaveLength(2)
  expect(service.requests[0]?.headers.get("authorization")).toBe("Bearer ru-test")
  expect(service.requests[0]?.url).toContain("?intent=transcription")
  const input = JSON.parse(frames[0]!).session.audio.input
  expect(input.turn_detection).toBeNull()
  expect(input.transcription.languages).toEqual(["ru"])
  expect(input.format.rate).toBe(24000)
  expect(JSON.parse(frames[1]!).audio).toBe(Buffer.from([11, 22]).toString("base64"))
  reader.end()
  reader.end()
  expect(await final.promise).toBe("Привет!")
  expect(frames).toHaveLength(3)
})

test("generic WS sends raw audio and accepts full revisions even if end precedes connection", async () => {
  const frames: (string | Buffer)[] = []
  const service = ws((client, data) => {
    frames.push(data)
    if (typeof data !== "string") {
      client.send(frame("partial", { text: "Да" }))
      client.send(frame("partial", { text: "Дом" }))
    } else if (JSON.parse(data).type === "end") client.send(frame("final", { text: "Дом." }))
  })
  const seen: string[] = []
  const final = Promise.withResolvers<string>()
  const reader = createProviders({ ASR_DRIVER: "ws", ASR_URL: service.url, OPENAI_API_KEY: "unrelated" }).asr(
    { partial: (t) => seen.push(t), final: final.resolve, error: final.reject },
    signal(),
  )
  reader.write(Uint8Array.of(2, 4))
  reader.end()
  expect(await final.promise).toBe("Дом.")
  expect(seen).toEqual(["Да", "Дом"])
  expect(frames[1]).toEqual(Buffer.from([2, 4]))
  expect(service.requests[0]?.headers.get("authorization")).toBeNull()
})

test("aborting recognition closes upstream and does not report a stale error", async () => {
  const opened = Promise.withResolvers<void>(),
    closed = Promise.withResolvers<void>()
  const service = ws(() => opened.resolve(), closed.resolve)
  const control = new AbortController()
  const seen: string[] = []
  createProviders({ ASR_DRIVER: "ws", ASR_URL: service.url }).asr(
    {
      partial: (t) => seen.push(t),
      final: (t) => seen.push(t),
      error: (err) => seen.push(err.message),
    },
    control.signal,
  )
  await opened.promise
  control.abort()
  await closed.promise
  expect(seen).toEqual([])
})

test("file-only ASR uploads Russian interim and final snapshots as correctly sized WAV", async () => {
  const audio: ArrayBuffer[] = [],
    hints: (FormDataEntryValue | null)[] = []
  const url = http(async (request) => {
    const form = await request.formData()
    hints.push(form.get("language"))
    audio.push(await (form.get("file") as Blob).arrayBuffer())
    return Response.json({ text: audio.length === 1 ? "Как" : "Как дела?" })
  })
  const first = Promise.withResolvers<string>(),
    final = Promise.withResolvers<string>()
  const reader = createProviders({ ASR_DRIVER: "http", ASR_MODEL: "whisper-1", ASR_URL: url }).asr(
    { partial: first.resolve, final: final.resolve, error: final.reject },
    signal(),
  )
  reader.write(new Uint8Array(36_000))
  expect(await first.promise).toBe("Как")
  reader.write(new Uint8Array(32))
  reader.end()
  expect(await final.promise).toBe("Как дела?")
  expect(hints).toEqual(["ru", "ru"])
  expect(audio.map((b) => b.byteLength)).toEqual([36044, 36076])
  expect(Buffer.from(audio[0]!).readUInt32LE(24)).toBe(24000)
  expect(Buffer.from(audio[1]!).readUInt32LE(40)).toBe(36032)
})

test("SSE yields split UTF-8 before the response completes and stops at [DONE]", async () => {
  const next = Promise.withResolvers<void>()
  const requests: unknown[] = []
  const url = http(async (req) => {
    requests.push(await req.json(), req.headers.get("authorization"))
    return new Response(
      new ReadableStream({
        async start(controller) {
          const first = Buffer.from(
            ': keep-alive\r\n\r\ndata: {"choices":[{"delta":{"content":"Привет"}}]}\r\n\r\n',
          )
          const split = first.indexOf("Пр") + 1
          controller.enqueue(first.subarray(0, split))
          await Bun.sleep(3)
          controller.enqueue(first.subarray(split))
          await next.promise
          controller.enqueue(Buffer.from('data: {"choices":[{"delta":{"content":"!"}}]}\n\ndata: [DONE]\n\n'))
          controller.close()
        },
      }),
      { headers: { "content-type": "text/event-stream" } },
    )
  })
  const api = createProviders({ LLM_URL: url, LLM_MODEL: "local", LLM_API_KEY: "own-key" })
  const messages = [{ role: "user" as const, content: "Hi" }]
  const iter = api.chat(messages, signal())[Symbol.asyncIterator]()
  expect((await iter.next()).value).toBe("Привет")
  next.resolve()
  expect((await iter.next()).value).toBe("!")
  expect((await iter.next()).done).toBeTrue()
  expect(requests).toEqual([{ model: "local", stream: true, messages }, "Bearer own-key"])
})

test("OpenAI HTTP speech handles odd PCM chunk boundaries, guards format and suppresses server error bodies", async () => {
  const next = Promise.withResolvers<void>()
  const requests: unknown[] = []
  const url = http(async (req) => {
    requests.push(await req.json())
    if (requests.length === 2) return new Response("sensitive", { status: 403 })
    if (requests.length === 3) return new Response("bad codec", { headers: { "content-type": "audio/mpeg" } })
    return new Response(
      new ReadableStream({
        async start(controller) {
          controller.enqueue(Uint8Array.of(1, 2, 3))
          await next.promise
          controller.enqueue(Uint8Array.of(4))
          controller.close()
        },
      }),
      { headers: { "content-type": "audio/pcm" } },
    )
  })
  const api = createProviders({ TTS_DRIVER: "http", TTS_URL: url, TTS_MODEL: "local", TTS_VOICE: "an" })
  const iter = api.tts("Ja.", "de", signal())[Symbol.asyncIterator]()
  expect([...(await iter.next()).value]).toEqual([1, 2])
  next.resolve()
  expect([...(await iter.next()).value]).toEqual([3, 4])
  expect((await iter.next()).done).toBeTrue()
  expect(requests[0]).toEqual({ model: "local", voice: "an", input: "Ja.", response_format: "pcm" })
  await expect(collect(api.tts("Hi", "en", signal()))).rejects.toThrow("TTS HTTP 403")
  await expect(collect(api.tts("Hi", "en", signal()))).rejects.toThrow("raw 24 kHz")
})

test("OpenAI Realtime speech uses exact input, language and voice, returning decoded PCM", async () => {
  const seen: string[] = []
  const service = ws((client, data) => {
    seen.push(data.toString())
    client.send(frame("response.output_audio.delta", { delta: "AQI=" }))
    client.send(frame("response.done", { response: { status: "completed" } }))
  })
  const api = createProviders({ TTS_URL: service.url, TTS_VOICE: "marin" })
  expect(Buffer.concat(await collect(api.tts("Привет!", "ru", signal())))).toEqual(Buffer.from([1, 2]))
  const { response } = JSON.parse(seen[0]!)
  expect(response.instructions).toContain("Russian")
  expect(response.input[0].content[0].text).toBe("Привет!")
  expect(response.audio.output.voice).toBe("marin")
  expect(response.audio.output.format.rate).toBe(24000)
  expect(api.ttsStream).toBeUndefined()
})

for (const driver of ["ws", "elevenlabs"]) {
  test(driver + " speech returns PCM before next text delta is available", async () => {
    const seen: string[] = []
    const next = Promise.withResolvers<void>()
    const service = ws((client, data) => {
      seen.push(data.toString())
      const msg = JSON.parse(data.toString())
      if (msg.text === "" || msg.type === "end") client.send(JSON.stringify({ type: "done", is_final: true }))
      else if (msg.text?.trim())
        client.send(driver === "ws" ? Buffer.from([5, 6]) : JSON.stringify({ audio: "BQY=" }))
    })
    const api = createProviders({
      TTS_DRIVER: driver,
      TTS_URL: service.url,
      TTS_API_KEY: "local-key",
      TTS_VOICE: "s",
    })
    async function* input() {
      yield "Wie "
      await next.promise
      yield "geht’s?"
    }
    const iter = api.ttsStream!(input(), "de", signal())[Symbol.asyncIterator]()
    expect([...(await iter.next()).value]).toEqual([5, 6])
    expect(seen).toHaveLength(2)
    next.resolve()
    expect([...(await iter.next()).value]).toEqual([5, 6])
    expect((await iter.next()).done).toBeTrue()
    if (driver === "elevenlabs") {
      expect(service.requests[0]?.headers.get("xi-api-key")).toBe("local-key")
      expect(service.requests[0]?.url).toContain("language_code=de")
      expect(service.requests[0]?.url).toContain("output_format=pcm_24000")
    }
  })
}

test("punch-in cancels upstream speech even while its text source is waiting", async () => {
  const start = Promise.withResolvers<void>(),
    stop = Promise.withResolvers<void>(),
    text = Promise.withResolvers<void>()
  const service = ws(() => start.resolve(), stop.resolve)
  const api = createProviders({ TTS_DRIVER: "ws", TTS_URL: service.url })
  const control = new AbortController()
  async function* input() {
    await text.promise
    yield "late"
  }
  const promise = collect(api.ttsStream!(input(), "en", control.signal))
  await start.promise
  control.abort()
  await expect(promise).rejects.toThrow()
  await stop.promise
  text.resolve()
})

test("ASR preempts a still-pending draft instead of delaying the final request", async () => {
  const started = Promise.withResolvers<void>(),
    finish = Promise.withResolvers<void>()
  let count = 0
  const url = http(async (request) => {
    await request.arrayBuffer()
    if (++count === 1) {
      started.resolve()
      await finish.promise
      return Response.json({ text: "Неверно" })
    }
    return Response.json({ text: "Верно" })
  })
  const result = Promise.withResolvers<string>()
  const partials: string[] = []
  const reader = createProviders({ ASR_DRIVER: "http", ASR_URL: url }).asr(
    {
      partial: (t) => partials.push(t),
      final: result.resolve,
      error: result.reject,
    },
    signal(),
  )
  reader.write(new Uint8Array(38_400))
  await started.promise
  reader.write(new Uint8Array(38_400))
  reader.end()
  try {
    expect(await result.promise).toBe("Верно")
    expect(count).toBe(2)
    expect(partials).toEqual([])
  } finally {
    finish.resolve()
  }
})

test("incomplete SSE and odd-length PCM report transport errors", async () => {
  const llm = http(() => new Response('data: {"choices":[{"delta":{"content":"Д"}}]}\n\n'))
  const tts = http(() => new Response(Uint8Array.of(1, 2, 3)))
  const api = createProviders({ LLM_URL: llm, TTS_DRIVER: "http", TTS_URL: tts })
  await expect(collect(api.chat([], signal()))).rejects.toThrow("Incomplete LLM")
  await expect(collect(api.tts("Д", "ru", signal()))).rejects.toThrow("incomplete PCM")
})

test("unexpected ASR socket closure terminates exactly once and never exposes provider errors", async () => {
  const service = ws((client) => client.close(1011, "private provider detail"))
  const seen: string[] = []
  const ended = Promise.withResolvers<void>()
  createProviders({ ASR_DRIVER: "ws", ASR_URL: service.url }).asr(
    {
      partial() {},
      final() {},
      error(error) {
        seen.push(error.message)
        ended.resolve()
      },
    },
    signal(),
  )
  await ended.promise
  expect(seen).toEqual(["ASR socket closed before completion"])
})
