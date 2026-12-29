import { test, expect } from "bun:test"
import { readFileSync } from "node:fs"
import {
  cardsFor,
  lessons,
  topics,
  exampleFor,
  words,
  picture,
  spokenWords,
  spokenLines,
  highlights,
} from "../src/learning/content"
import { cues, sceneCues, additions } from "../src/learning/lexicon"
import { tokens, wordId, speechMatches } from "../src/learning/token"
import { stressRussian } from "../scripts/stress"

test("all spoken forms have a single stable card, also in lesson and topic views", () => {
  const byForm = new Map(words.map((p) => [p.ru.toLowerCase(), p]))
  const saved = new Map()
  const deck = cardsFor("", lessons[0], saved, true)
  const expected = new Set<string>()
  for (const topic of topics) {
    const pool = new Set(cardsFor(topic.id, lessons[0], saved, true))
    for (const l of topic.scenes) {
      const selected = cardsFor("lesson", l, saved, true)
      const included = new Set(cardsFor("lesson", l, saved))
      const text = spokenLines(l)
        .map((p) => p.ru)
        .join(" ")
      // Independent audit. Reject digits or non-Cyrillic tokens silently lost by indexing.
      const forms = new Set(
        text
          .toLowerCase()
          .split(/[^\p{L}\d-]+/u)
          .filter((x) => x && x !== "-"),
      )
      expect(new Set(selected.map((p) => p.ru.toLowerCase()))).toEqual(forms)
      expect(selected).toEqual(spokenWords(l))
      for (const form of forms) {
        expected.add(form)
        const p = byForm.get(form)!
        expect(pool.has(p) && included.has(p)).toBeTrue()
        const sample = exampleFor(p, "lesson", l)
        if (sample) {
          expect(spokenLines(l)).toContainEqual(sample.line)
          expect(tokens(sample.blank)).not.toContain(form)
          expect(sample.blank).toContain("___")
        }
      }
    }
  }
  expect(expected.size).toBe(980)
  expect(deck).toHaveLength(expected.size)
  expect(new Set(deck.map((p) => p.ru.toLowerCase()))).toEqual(expected)
  expect(highlights).toHaveLength(600)
  expect(words.length).toBe(1414)
  expect(new Set(cardsFor("", lessons[0], saved))).toEqual(new Set(words))
  for (const p of additions) {
    expect(p.id).toBe(wordId(p.ru))
    expect(expected.has(p.ru)).toBeTrue()
  }
  expect(byForm.get("можно")?.id).toBe("cafe-w1")
  expect(byForm.get("рублей")?.id).not.toBe(byForm.get("рубль")?.id)
})
test("recognition tolerates punctuation, stress, hyphenation and ё but checks the actual word form", () => {
  expect(tokens("О! Ты по-немецки, кто-то, всё?")).toEqual(["о", "ты", "по-немецки", "кто-то", "всё"])
  expect(wordId("всё")).not.toBe(wordId("все"))
  expect(speechMatches("ПО немецки!", "по-немецки")).toBeTrue()
  expect(speechMatches("  ЕЩЕ…", "ещё")).toBeTrue()
  expect(speechMatches("дела́", "дела")).toBeTrue()
  expect(speechMatches("пойдём", "пойду")).toBeFalse()
  expect(speechMatches("за то", "зато")).toBeFalse()
  expect(speechMatches("доброе утро!", "утро", "Доброе утро!")).toBeTrue()
  expect(speechMatches("добрый вечер", "утро", "Доброе утро!")).toBeFalse()
  expect(speechMatches("", "я")).toBeFalse()
  expect(stressRussian("Плачу картой.")).toBe("Плачу́ картой.")
  expect(stressRussian("Оплачу картой.")).toBe("Оплачу картой.")
})
test("every card and conversation has distinct, attributed, self-contained vector art", () => {
  const seen = new Set<string>()
  function check(path: string) {
    const svg = readFileSync("public" + path, "utf8")
    expect(svg).toMatch(/^<svg [^>]+viewBox=/)
    expect(svg).toContain("CC BY 4.0")
    expect(svg).toContain("<path")
    expect(svg).not.toMatch(/<(?:text|script|foreignObject|image)\b|\shref=|\son\w+=/i)
    expect(seen.has(svg)).toBeFalse()
    seen.add(svg)
  }
  expect(cues.size).toBe(words.length)
  for (const p of words) {
    expect(cues.has(p.id)).toBeTrue()
    check(picture(p))
  }
  expect(sceneCues.size).toBe(lessons.length)
  for (const l of lessons) {
    expect(sceneCues.get(l.id)).toHaveLength(3)
    const path = "/scenes/" + l.id + ".svg"
    for (const line of l.lines) expect(picture(line)).toBe(path)
    check(path)
  }
}, 30000)
