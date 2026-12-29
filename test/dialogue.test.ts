import { test, expect } from "bun:test"
import { lessons, phrases, cardsFor } from "../src/learning/content"
import { Dialogue, version, clip } from "../src/learning/dialogue"

test("100 dialogues alternate one teacher turn and one reply until complete", () => {
  for (const lesson of lessons) {
    const d = new Dialogue(lesson)
    for (let n = 0; n < 6; n += 2) {
      expect(d.turn).toBe(n)
      expect(d.lastVisible).toBe(n + 1)
      expect(d.expected).toBe(lesson.lines[n + 1])
      expect(d.answer(" ")).toBeFalse()
      expect(d.answer(lesson.lines[n + 1].ru.toUpperCase())).toBeTrue()
      expect(d.accept()).toBeFalse()
    }
    expect(d.finished).toBeTrue()
    expect(d.answer("ещё")).toBeFalse()
    expect(d.replies.length).toBe(3)
  }
})
test("transcripts stay separate from prompts and offline takes are never invented", () => {
  const d = new Dialogue(lessons[0])
  const audio = [new Int16Array([27, 330, 510])]
  expect(d.answer("Нет, спасибо", audio)).toBeFalse()
  expect(d.turn).toBe(0)
  expect(d.retry).toBeTrue()
  expect(d.replies[0].text).toBe("Нет, спасибо")
  expect(d.answer("Можно меню пожалуйста")).toBeTrue()
  expect(d.replies[0].audio).toBe(audio)
  expect(d.answer("", audio)).toBeFalse()
  expect(d.replies[2].text).toBe("")
  expect(d.accept()).toBeTrue()
  expect(d.accept()).toBeFalse()
  expect(d.turn).toBe(4)
})
test("both teachers have Russian clips for every phrase and separate, reviewable introductions", () => {
  const meeting = lessons[1]
  const teacher = version(meeting.lines[0], "maxim")
  expect(teacher.ru).toBe("Привет, я Максим!")
  expect(cardsFor("lesson", meeting, new Map([[teacher.id, 1]]))).toContainEqual(teacher)
  for (const p of phrases)
    expect(Bun.file("public/voice/" + clip(p, "ru", "maxim")).size).toBeGreaterThan(1000)
})
