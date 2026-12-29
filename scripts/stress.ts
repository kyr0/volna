// Piper’s Russian eSpeak voice accepts a combining acute after the stressed vowel.
// These readings are specific to the built-in dialogues (e.g. плачу́ means I pay).
const accents = new Map(
  [
    "алле́ргия",
    "ве́чера",
    "воды́",
    "глаза́",
    "дела́",
    "здо́рово",
    "мою́",
    "но́мера",
    "носки́",
    "окна́",
    "о́строва",
    "паспорта́",
    "плачу́",
    "по́езда",
    "пото́м",
    "приходи́те",
    "реки́",
    "са́хара",
    "сестры́",
    "спала́",
    "тени́",
    "уже́",
    "утра́",
    "часа́",
  ].map((word) => [word.replace("\u0301", ""), word.indexOf("\u0301")]),
)

/** Preserve case and punctuation. Pass the result only to the offline voice. */
export function stressRussian(text: string) {
  return text.replace(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*/gu, (word) => {
    const offset = accents.get(word.toLowerCase())
    return offset === undefined ? word : word.slice(0, offset) + "\u0301" + word.slice(offset)
  })
}
