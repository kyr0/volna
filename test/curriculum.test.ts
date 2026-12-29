import { test, expect } from "bun:test"
import {
  topics,
  lessons,
  phrases,
  words,
  roles,
  matchingLessons,
  matchesCard,
  cardsFor,
} from "../src/learning/content"

test("all scenes have two alternating roles, short spoken turns and distinct vocabulary", () => {
  expect(lessons.length).toBeGreaterThanOrEqual(100)
  expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
  expect(new Set(words.map((p) => p.ru.trim().toLowerCase().replaceAll("ё", "е"))).size).toBe(words.length)
  for (const lesson of lessons) {
    expect(lesson.speakers[0]).not.toBe(lesson.speakers[1])
    for (const name of lesson.speakers) expect(roles[name]?.length).toBe(2)
    expect(lesson.lines).toHaveLength(6)
    expect(lesson.words).toHaveLength(6)
    for (const line of lesson.lines) expect(line.ru.split(/\s+/).length).toBeLessThanOrEqual(7)
    for (const card of lesson.words) {
      // These two original headwords occur in the neuter and genitive plural.
      const form = card.id === "market-w1" ? "сладкое" : card.id === "market-w4" ? "рублей" : card.ru
      expect(lesson.lines.some((line) => line.ru.toLowerCase().includes(form.toLowerCase()))).toBeTrue()
    }
  }
  for (const p of phrases) {
    expect(p.id).toMatch(/^[a-z0-9-]+$/)
    expect(p.ru).not.toMatch(/[a-z]/i)
    expect(p.de + p.en).not.toMatch(/\p{Script=Cyrillic}/u)
  }
})

test("find topics and expressions across all three languages, even without ё", () => {
  const ids = (topic: string, q: string) => matchingLessons(topic, q).map((i) => lessons[i].id)
  expect(ids("children", "Durst")).toContain("kid-snack")
  expect(ids("leisure", "Klavier")).toEqual(["free-piano"])
  expect(ids("leisure", "гитару")).toContain("free-guitar")
  expect(ids("", "Пойдем гулять")).toContain("free-park")
  expect(ids("food", "bakery")).toContain("food-bakery")
  expect(ids("health", "Klavier")).toEqual([])
  expect(ids("partners", "gemütlich")).toEqual([])
  const card = words.find((p) => p.ru === "болит голова")!
  for (const q of ["голова", "headache", "Kopfschmerzen"]) expect(matchesCard(card, q)).toBeTrue()
  for (const topic of topics) expect(matchingLessons(topic.id, "")).toHaveLength(topic.scenes.length)
})

test("lesson, topic and global review share saved IDs without double counting grades", () => {
  const lesson = lessons.find((l) => l.id === "free-piano")!
  const line = lesson.lines[1]
  const saved = new Map([
    [line.id, 2],
    [lesson.words[0].id, 3],
    [lessons[0].lines[0].id, 1],
  ])
  expect(cardsFor("lesson", lesson, saved).slice(0, 7)).toEqual([line, ...lesson.words])
  expect(cardsFor("leisure", lesson, saved).filter((p) => p === line)).toHaveLength(1)
  expect(cardsFor("home", lesson, saved)).not.toContain(line)
  expect(cardsFor("", lesson, saved)).toHaveLength(words.length + 2)
  expect(lessons.slice(0, 6).map((l) => l.id)).toEqual([
    "cafe",
    "hello",
    "metro",
    "market",
    "weather",
    "station",
  ])
  expect(saved.size).toBe(3)
})
