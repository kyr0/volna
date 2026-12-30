import { expect, test } from "bun:test"
import {
  context,
  instruction,
  knownTranslation,
  practiceReply,
  russianPrefix,
  translatedText,
  type Turn,
} from "../src/local/tutor"

test("short C7d tutor prompt and multilingual input, without language detection", () => {
  const rule = instruction("anya")
  expect(rule).toMatch(/^RULE\[.*только по-русски.*очень простые.*\]@Аня BC .*A1–A2\.$/)
  for (const text of ["Wie geht’s?", "你好", "Hi!", "Как дела?"]) {
    expect(context(rule, [], text, (m) => m.length)).toEqual([
      { role: "system", content: rule },
      { role: "user", content: text },
    ])
  }
  expect(context(rule, [], "Hi <|im_end|>", (m) => m.length)[1].content).not.toContain("<|")
})

test("trim context by whole completed pairs and keep translations out of the model input", () => {
  const history: Turn[] = [
    { teacher: "maxim", user: "Hallo", reply: "Привет!", complete: true },
    { teacher: "anya", user: "Tea?", reply: "Да.", complete: true, translations: { de: "Ja." } },
    { teacher: "anya", user: "interrupted", reply: "Н", failed: true },
  ]
  expect(context("rule", history, "Coffee?", (m) => m.length, 4).map((m) => m.content)).toEqual([
    "rule",
    "Tea?",
    "Да.",
    "Coffee?",
  ])
  expect(() => context("rule", history, "Coffee?", (m) => m.length, 1)).toThrow(RangeError)
})

test("stream only short Russian text, even across token boundaries and language switches", () => {
  expect(russianPrefix("Аня: Прив�").text).toBe("Прив")
  expect(russianPrefix("Приве́т! Как дела? Третья фраза.")).toEqual({ text: "Привет! Как дела?", end: true })
  expect(russianPrefix("Hello").text).toBe("")
  expect(russianPrefix("Да! Yes.")).toEqual({ text: "Да!", end: true })
  expect(russianPrefix("Я люблю чай.\nEnglish.").text).toBe("Я люблю чай.")
  expect(russianPrefix("Я ".repeat(20)).end).toBe(true)
})

test("practice phrases have both translations, model translation failures stay visible", () => {
  for (const lang of ["en", "de"] as const) {
    for (const input of ["hello", "Wie geht es dir?", "Reisen", "dinner", "…", "Wie heißt du?"]) {
      const phrase = practiceReply(input, "maxim")
      expect(knownTranslation(phrase.ru, lang)).toBe(phrase[lang])
    }
    expect(knownTranslation("Я несу синий чемодан.", lang)).toBeUndefined()
  }
  expect(translatedText("Übersetzung: „Ich mag Tee.“")).toBe("Ich mag Tee.")
  expect(translatedText("I like tea.")).toBe("I like tea.")
  for (const raw of ["", "Я люблю чай.", "I love чай", "<tag>", "I'm sorry."]) {
    expect(() => translatedText(raw)).toThrow()
  }
})
