import { expect, test } from "bun:test"
import { classifier, rank, lidPack } from "../src/local/language"
import { Sentences } from "../src/local/speech"

test("route the highest supported result, never invent a fallback", () => {
  expect(
    rank([
      { language: "fr", score: 0.99 },
      { language: "ru", score: 0.09 },
      { language: "de", score: 0.14 },
      { language: "en", score: NaN },
    ]),
  ).toEqual([
    { language: "de", probability: 0.14 },
    { language: "ru", probability: 0.09 },
  ])
  expect(rank([{ language: "es", score: 1 }])).toEqual([])
})

test("pinned defuss-lid recognizes the three chat languages", async () => {
  const data = await Bun.file("node_modules/defuss-lid/models/fastText-pq-dno/der_3.dlid").arrayBuffer()
  expect(new Bun.CryptoHasher("sha256").update(data).digest("hex")).toBe(lidPack.sha256)
  const predict = classifier(data)
  expect(predict("Вы готовы заказать?")[0]?.language).toBe("ru")
  expect(predict("Guten Morgen.")[0]?.language).toBe("de")
  expect(predict("Would you like some tea?")[0]?.language).toBe("en")
  expect(predict("123?!")).toEqual([])
})

test("read stable sentences once before the final token and preserve emotion", () => {
  const phrases: string[][] = []
  const reader = new Sentences((...args) => phrases.push(args))
  reader.tone("curious")
  reader.update("Привет")
  expect(phrases).toEqual([])
  reader.update("Привет! Ка")
  expect(phrases).toEqual([["Привет!", "curious"]])
  const text = "Привет! Как дела? Хорошо"
  reader.update(text)
  reader.update(text, true)
  reader.update(text, true)
  expect(phrases).toEqual([
    ["Привет!", "curious"],
    ["Как дела?", "curious"],
    ["Хорошо", "neutral"],
  ])
})

test("long replies split within the API limit without dropping words", () => {
  const parts: string[] = []
  const reader = new Sentences((text) => parts.push(text))
  const text = "Спасибо ".repeat(185).trim()
  reader.update(text, false)
  expect(parts.length).toBeGreaterThan(0)
  reader.update(text, true)
  expect(parts.every((part) => part.length <= 560)).toBe(true)
  expect(parts.join(" ")).toEqual(text)
})
