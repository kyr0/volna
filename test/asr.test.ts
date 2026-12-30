import { expect, test } from "bun:test"
import { recognizeBest } from "../src/local/asr"
import { classifier } from "../src/local/language"
import { packFor } from "../vendor/tinyasr/asr/index"

// Use the installed package's identical language pack for offline tests only.
const detect = classifier(
  await Bun.file("node_modules/defuss-lid/models/fastText-pq-dno/der_3.dlid").arrayBuffer(),
)

test("automatic ASR combines acoustic evidence with language identification", () => {
  const texts = { ru: "Привет! Как дела?", en: "Can you help me?", de: "Wie geht es dir?" }
  const languages = ["ru", "de", "en"] as const
  for (const language of languages) {
    const hypotheses = languages.map((lang) => ({
      lang,
      text: texts[lang],
      meanLogp: language === lang ? -0.13 : -1.6,
    }))
    const expected = { language, text: texts[language] }
    expect(recognizeBest(hypotheses, detect)).toEqual(expected)
    expect(recognizeBest(hypotheses.reverse(), detect)).toEqual(expected)
  }
  expect(recognizeBest([], detect)).toBeUndefined()
  expect(recognizeBest([{ lang: "en", text: "…", meanLogp: -0.1 }], detect)).toBeUndefined()
})

test("ASR shares the English and Russian download, restricts languages and ships its browser ABI", async () => {
  expect(packFor("en")).toBe(packFor("ru"))
  expect(packFor("de")).not.toBe(packFor("ru"))
  expect(() => packFor("fr" as never)).toThrow()
  const binary = await Bun.file("vendor/tinyasr/asr/native/tinyasr.wasm").arrayBuffer()
  const { instance } = await WebAssembly.instantiate(binary, { env: { now: () => performance.now() / 1000 } })
  expect(instance.exports.tinyasr_session_mean_logp).toBeFunction()
  expect(instance.exports.tinyasr_load_asr).toBeFunction()
})

test("Russian prior resolves close calls and leaves clear German or English evidence intact", () => {
  // VAD-gated recording of привет. The English decoder preferred a homophone.
  expect(
    recognizeBest(
      [
        { lang: "ru", text: "Привет!", meanLogp: -0.620548 },
        { lang: "de", text: "Privat.", meanLogp: -0.821666 },
        { lang: "en", text: "Private", meanLogp: -0.13827 },
      ],
      detect,
    ),
  ).toEqual({ language: "ru", text: "Привет!" })
  expect(
    recognizeBest(
      [
        { lang: "ru", text: "Привет!", meanLogp: -0.89 },
        { lang: "en", text: "Private", meanLogp: -0.14 },
      ],
      detect,
    )?.language,
  ).toBe("ru")
  const competing = [
    { lang: "ru" as const, text: "Как дела?", meanLogp: -0.36 },
    { lang: "en" as const, text: "How are you?", meanLogp: -0.18 },
  ]
  expect(recognizeBest(competing, detect)?.language).toBe("ru")
  competing[0]!.meanLogp = -1.12
  expect(recognizeBest(competing, detect)?.language).toBe("en")
  expect(
    recognizeBest(
      [
        { lang: "ru", text: "Пишара.", meanLogp: -0.63 },
        { lang: "de", text: "Wie schade.", meanLogp: -0.2 },
      ],
      detect,
    )?.language,
  ).toBe("de")
})
