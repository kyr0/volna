import { expect, test } from "bun:test"
import { alternatives, initialMode, exercise, cursorAfterGrade, typedMatches } from "../src/learning/practice"
import { phrases, words } from "../src/learning/content"
import { speechMatches } from "../src/learning/token"

test("mixed practice covers three tasks per cycle, fixed modes leave the cursor alone", () => {
  expect(initialMode(null)).toBe("mixed")
  expect(initialMode("unknown")).toBe("mixed")
  let cursor = 0
  const sequence = []
  for (let i = 0; i < 6; i++) {
    sequence.push(exercise("mixed", cursor))
    for (const fixed of ["read", "type", "speak", "choice"] as const) {
      expect(exercise(fixed, cursor)).toBe(fixed)
      expect(cursorAfterGrade(fixed, cursor)).toBe(cursor)
    }
    cursor = cursorAfterGrade("mixed", cursor)
  }
  expect(sequence).toEqual(["choice", "type", "speak", "choice", "type", "speak"])
})
test("Russian spelling checks tolerate stress and punctuation, never a partial answer", () => {
  expect(typedMatches("  ЕЩЁ! ", "ещё")).toBeTrue()
  expect(typedMatches("ЕЩЕ", "ещё")).toBeTrue()
  expect(typedMatches("Утро́.", "утро")).toBeTrue()
  expect(typedMatches("доброе УТРО", "утро", "Доброе утро!")).toBeTrue()
  for (const answer of ["", "  ", "...", "утра", "утро 5", "УТ РО", "morning", "быстрое утро", "утро! foo"])
    expect(typedMatches(answer, "утро", "Доброе утро!")).toBeFalse()
})
test("four distinct Russian choices, even for one saved word or an isolated line", () => {
  const target = { ...words[0], ru: "ещё", en: "more", de: "mehr" }
  const confusing = [
    { ...words[1], ru: "ЕЩЕ!", en: "other", de: "andere" },
    { ...words[2], ru: "дальше", en: "further or more", de: "weiter" },
    { ...words[3], ru: "больше", en: "greater", de: "mehr" },
  ]
  const original = [target, ...confusing]
  const answers = alternatives(target, original, words, () => 0.5)
  expect(answers).toHaveLength(4)
  expect(answers.filter((x) => x === target)).toHaveLength(1)
  for (const distractor of confusing) expect(answers).not.toContain(distractor)
  expect(original).toEqual([target, ...confusing])
  let seed = 5
  const positions = new Set<number>()
  for (const p of phrases) {
    const options = alternatives(p, [p], phrases, () => (seed = (seed * 16807) % 2147483647) / 2147483647)
    expect(options).toHaveLength(4)
    expect(new Set(options.map((a) => a.id)).size).toBe(4)
    expect(options.filter((a) => speechMatches(a.ru, p.ru))).toEqual([p])
    positions.add(options.indexOf(p))
  }
  expect(positions.size).toBe(4)
})
