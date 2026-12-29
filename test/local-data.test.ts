import { expect, test } from "bun:test"
import { createMemoryBackend, openDatabase } from "defuss-db"
import { localData, localReviews } from "../src/local-data"
import { words } from "../src/learning/content"
import { wordId } from "../src/learning/token"
import { createProviders } from "../vendor/defuss-backplane/src/russian/providers"

test("local review transactions reject stale tabs and survive reopening without a server", async () => {
  const backend = createMemoryBackend()
  const open = async () => localReviews(await openDatabase(backend, { name: "test" }))
  const providers = createProviders({})
  const a = await open(),
    b = await open()
  const id = words[0].id
  const post = (body: object, db = a, path = "/api/reviews") =>
    localData(
      path,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
      providers,
      db,
    )
  const grade = { action: "grade", id, rating: "good", reps: 0 }
  try {
    expect((await post({ ...grade, id: "bogus" })).status).toBe(400)
    expect((await post({ ...grade, rating: "skip" })).status).toBe(400)
    await a.save(id)
    const result = await Promise.all([post(grade), post(grade, b)])
    expect(result.map((r) => r.status).sort()).toEqual([200, 409])
    await b.save(id)
    expect((await b.list())[0]).toMatchObject({ id, reps: 1, interval: 86400000 })
    const card = {
      id: wordId("борщ"),
      ru: "борщ",
      en: "beet soup",
      de: "Borschtsch",
      mood: "neutral",
      image: "cafe-w0",
    } as const
    expect(await a.addWord(card)).toEqual(card)
    expect(await b.addWord({ ...card, de: "Suppe" })).toEqual(card)
    expect((await post({ words: ["борщ"] }, b, "/api/words")).status).toBe(200)
    expect((await post({ words: ["<script>"] }, b, "/api/words")).status).toBe(400)
    expect((await post({ ...grade, id: card.id }, b)).status).toBe(200)
  } finally {
    await a.close()
    await b.close()
  }
  const reopened = await open()
  try {
    const state = await localData("/api/state", undefined, providers, reopened)
    expect(await state.json()).toMatchObject({
      providers: providers.status,
      custom: [{ ru: "борщ" }],
      reviews: expect.arrayContaining([
        expect.objectContaining({ id, reps: 1 }),
        expect.objectContaining({ id: wordId("борщ"), reps: 1 }),
      ]),
    })
  } finally {
    await reopened.close()
  }
})
