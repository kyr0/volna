import { test, expect } from "bun:test"
import { emotions } from "../vendor/defuss-backplane/src/russian/emotion"
test("streamed control tags stay off the transcript, even when split inside words", () => {
  let text = "",
    moods: string[] = []
  const parse = emotions(
    (m) => moods.push(m),
    (part) => {
      text += part
    },
  )
  for (const delta of ["[hap", "py]Прив", "ет! [cur", "ious]Как ты?"]) parse.push(delta)
  parse.finish()
  expect(moods).toEqual(["happy", "curious"])
  expect(text).toBe("Привет! Как ты?")
})
test("untagged text and unknown expressions never activate arbitrary controls", () => {
  let text = "",
    mood = ""
  const p = emotions(
    (m) => {
      mood = m
    },
    (v) => {
      text += v
    },
  )
  p.push("Unmarked [weird]text.")
  p.finish()
  expect(mood).toBe("neutral")
  expect(text).toBe("Unmarked text.")
})
