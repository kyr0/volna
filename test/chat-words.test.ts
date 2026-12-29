import { expect, test } from "bun:test"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { words, type Phrase } from "../src/learning/content"
import { cues } from "../src/learning/lexicon"
import { wordId } from "../src/learning/token"
import { createProviders, type Message } from "../vendor/defuss-backplane/src/russian/providers/index"
import { startServer } from "../vendor/defuss-backplane/src/russian/server"

test("selected chat words are validated, translated once, illustrated and reviewable across restarts", async () => {
  const root = await mkdtemp(join(tmpdir(), "volna-words-"))
  const soup = { ru: "борщ", en: "beet soup", de: "Rote-Bete-Suppe", emoji: "🍲" }
  const other = { ru: "по-итальянски", en: "in Italian", de: "auf Italienisch", emoji: "🦔" }
  const forms = [soup.ru, other.ru]
  const requests: Message[][] = []
  let reply = ""
  const upstream = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(req) {
      requests.push(((await req.json()) as { messages: Message[] }).messages)
      const delta = (content: string) =>
        "data: " + JSON.stringify({ choices: [{ delta: { content } }] }) + "\n\n"
      return new Response(delta(reply.slice(0, 9)) + delta(reply.slice(9)) + "data: [DONE]\n\n", {
        headers: { "content-type": "text/event-stream" },
      })
    },
  })
  const providers = createProviders({ LLM_URL: "http://127.0.0.1:" + upstream.port + "/v1/chat/completions" })
  const start = (db = root) => startServer({ port: 0, root: db, publicDir: root, providers })
  let app = start()
  const origin = () => "http://127.0.0.1:" + app.port
  const post = (body: object, path = "words", from = origin()) =>
    fetch(origin() + "/api/" + path, {
      method: "POST",
      headers: { origin: from, "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  const state = async () => (await fetch(origin() + "/api/state")).json()
  try {
    expect((await post({ words: forms }, "words", "https://other.invalid")).status).toBe(403)
    for (const invalid of [[], ["ёж!"], ["Ёж"], ["раз два"], ["а--б"], ["а".repeat(65)], Array(17).fill("а")])
      expect((await post({ words: invalid })).status).toBe(400)
    expect((await post({ words: forms, transcript: "ignored" })).status).toBe(400)
    expect((await post({ words: ["привет"] })).status).toBe(200)
    expect(requests).toHaveLength(0)
    for (const invalid of [
      [soup],
      [other, soup],
      [soup, { ...other, ru: "замена" }],
      [soup, { ...other, de: undefined }],
      [soup, { ...other, en: "<script>alert(1)</script>" }],
      [soup, { ...other, image: "../../secret" }],
      [soup, { ...other, emoji: "🍀🍀" }],
    ]) {
      reply = JSON.stringify(invalid)
      expect((await post({ words: forms })).status).toBe(502)
    }
    reply = JSON.stringify([soup, other]) + " trailing text"
    expect((await post({ words: forms })).status).toBe(502)
    expect(await state()).toMatchObject({ custom: [], reviews: [] })

    reply = JSON.stringify([soup, other])
    const selected = [soup.ru, "привет", ...forms]
    const response = await post({ words: selected })
    expect(response.status).toBe(200)
    const { cards } = (await response.json()) as { cards: Phrase[] }
    expect(requests.at(-1)).toMatchObject([
      { role: "system" },
      { role: "user", content: JSON.stringify({ words: forms }) },
    ])
    expect(cards[1]).toEqual(words.find((word) => word.ru === "привет")!)
    expect(cards[0]).toEqual(cards[2])
    expect(cards[0]).toMatchObject({
      id: wordId(soup.ru),
      ru: soup.ru,
      en: soup.en,
      de: soup.de,
      mood: "neutral",
    })
    expect(cues.get(cards[0].image!)).toBe("🍲")
    expect(cues.get(cards[3].image!)).toBe("💬")
    const grade = { id: cards[0].id, action: "grade", rating: "good", reps: 0 }
    expect((await post(grade, "reviews")).status).toBe(200)
    await app.close()
    app = start()
    const count = requests.length
    expect(await (await post({ words: selected })).json()).toEqual({ cards })
    expect(requests).toHaveLength(count)
    expect((await post(grade, "reviews")).status).toBe(409)
    expect((await post({ id: grade.id, action: "save" }, "reviews")).status).toBe(200)
    expect(await state()).toMatchObject({
      custom: expect.arrayContaining([cards[0], cards[3]]),
      reviews: [{ id: grade.id, reps: 1 }],
    })
    await app.close()
    app = start(join(root, "other"))
    expect((await post(grade, "reviews")).status).toBe(400)
    expect(await state()).toMatchObject({ custom: [], reviews: [] })
  } finally {
    await app.close()
    await upstream.stop(true)
    await rm(root, { recursive: true, force: true })
  }
})
