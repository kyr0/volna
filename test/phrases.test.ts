import { clip } from "../src/learning/dialogue"
import { test, expect } from "bun:test"
import { phrases, lessons, moods } from "../src/learning/content"
import { synthesis, type Output } from "../vendor/defuss-backplane/src/russian/synthesis"
import { createProviders } from "../vendor/defuss-backplane/src/russian/providers/index"

test("complete offline curriculum, unique stable IDs and voiced poses", async () => {
  expect(new Set(phrases.map((p) => p.id)).size).toBe(phrases.length)
  expect(new Set(lessons.flatMap((l) => l.lines.map((line) => line.mood)))).toEqual(new Set(moods))
  for (const item of phrases) {
    expect(item.ru).toMatch(/\p{Script=Cyrillic}/u)
    for (const lang of ["ru", "en", "de"] as const) {
      expect(item[lang].trim()).not.toBe("")
      const mp3 = Bun.file("public/voice/" + clip(item, lang))
      expect(mp3.size).toBeGreaterThan(1000)
    }
  }
})

test("fixed-input speech sends a word group mid-sentence and keeps concurrent PCM in order", async () => {
  const requests: string[] = []
  let release: () => void = () => {}
  const first = new Promise<void>((ok) => {
    release = ok
  })
  const service = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(req) {
      const { input } = (await req.json()) as { input: string }
      requests.push(input)
      if (input === "Мне") await first
      return new Response(new Uint8Array([input === "Мне" ? 1 : 2, 0]), {
        headers: { "Content-Type": "audio/pcm" },
      })
    },
  })
  const p = createProviders({ TTS_DRIVER: "http", TTS_URL: "http://127.0.0.1:" + service.port + "/speech" })
  const ctl = new AbortController()
  const got: Output[] = []
  const audio = synthesis(p, "en", ctl.signal, (m) => got.push(m))
  try {
    audio.tone("happy")
    audio.write("Мне ка")
    const until = performance.now() + 4000
    while (!requests.length && performance.now() < until) await Bun.sleep(5)
    expect(requests).toEqual(["Мне"])
    audio.write("пучино!")
    while (requests.length < 2 && performance.now() < until) await Bun.sleep(5)
    expect(requests).toEqual(["Мне", "капучино!"])
    expect(got.filter((m) => m instanceof Uint8Array)).toHaveLength(0)
    release()
    await audio.end()
    expect(got.map((m) => (m instanceof Uint8Array ? m[0] : m.type))).toEqual(["mood", 1, "mood", 2])
  } finally {
    release()
    ctl.abort()
    await service.stop(true)
  }
}, 10000)
