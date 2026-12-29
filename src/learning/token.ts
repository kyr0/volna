/** Keep hyphenated forms intact. ё and е can have distinct lexical meanings. */
export function tokens(text: string) {
  return (
    text
      .normalize("NFC")
      .replaceAll("\u0301", "")
      .toLowerCase()
      .match(/[а-яё]+(?:-[а-яё]+)*/gu) ?? []
  )
}
/** Stable ASCII storage keys independent of lesson order or dialogue edits. */
export function wordId(surface: string) {
  const alphabet = "-абвгдеёжзийклмнопрстуфхцчшщъыьэюя"
  return (
    "word-" +
    Array.from(surface, (c) => {
      const index = alphabet.indexOf(c)
      if (index < 0) throw new Error("Unrecognized word character " + c)
      return index.toString(36)
    }).join("")
  )
}

/** Preserve word boundaries when comparing speech. Recognizers often omit ё and hyphens. */
export function speechMatches(transcript: string, ru: string, context?: string) {
  const norm = (text: string) =>
    (
      text
        .normalize("NFC")
        .toLowerCase()
        .replaceAll("\u0301", "")
        .replaceAll("ё", "е")
        .match(/[\p{L}\d]+/gu) ?? []
    ).join(" ")
  const heard = norm(transcript)
  return heard !== "" && (heard === norm(ru) || (context !== undefined && heard === norm(context)))
}
