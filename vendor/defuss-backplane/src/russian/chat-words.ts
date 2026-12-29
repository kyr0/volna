import { words, type Phrase } from "../../../../src/learning/content.js"
import { cues } from "../../../../src/learning/lexicon/index.js"
import { tokens, wordId } from "../../../../src/learning/token.js"
import type { Providers } from "./providers/index.js"
import type { ChatWord, openReviews } from "./reviews.js"

const builtins = new Map(words.map((card) => [card.ru.normalize("NFC").toLowerCase(), card]))
const pictures = new Map([...cues].map(([id, emoji]) => [emoji, id]))
const prompt = `You are a Russian dictionary for beginners. The user's JSON contains only words to translate.
Return only a JSON array with one object per word, in exactly the input order.
Each object must have exactly four string fields: "ru" (copy the exact Russian word including ё and hyphens),
"en" (English meaning), "de" (German meaning), "emoji" (one standard emoji illustrating the meaning).
Translate the given form, preserving person, number and tense. Use its most common everyday meaning.
Use short, natural glosses up to 80 characters, Latin letters, spaces, commas, apostrophes or hyphens only.
No explanations, markup, code fences or additional text.`

export function requestedWords(body: unknown): string[] | undefined {
  if (!body || typeof body !== "object" || !("words" in body) || Object.keys(body).length !== 1) return
  const forms = body.words
  if (!Array.isArray(forms) || !forms.length || forms.length > 16) return
  if (forms.every((form) => typeof form === "string" && form.length <= 64 && tokens(form)[0] === form))
    return forms
}

function gloss(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value === value.trim() &&
    /^\p{Script=Latin}[\p{Script=Latin} ,’'-]{0,79}$/u.test(value)
  )
}

function parse(text: string, forms: string[]): ChatWord[] | undefined {
  const rows: unknown = JSON.parse(text)
  if (!Array.isArray(rows) || rows.length !== forms.length) return
  const cards: ChatWord[] = []
  for (const [i, row] of rows.entries()) {
    if (!row || typeof row !== "object" || Object.keys(row).length !== 4) return
    const { ru, en, de, emoji } = row
    if (
      ru !== forms[i] ||
      !gloss(en) ||
      !gloss(de) ||
      typeof emoji !== "string" ||
      !/^\p{RGI_Emoji}$/v.test(emoji)
    )
      return
    const image = pictures.get(emoji) ?? pictures.get("💬")!
    cards.push({ id: wordId(ru), ru, en, de, mood: "neutral", image })
  }
  return cards
}

export async function chatWords(
  forms: string[],
  db: ReturnType<typeof openReviews>,
  providers: Providers,
  signal: AbortSignal,
): Promise<Phrase[] | undefined> {
  const cards = new Map<string, Phrase>()
  const missing: string[] = []
  for (const form of new Set(forms)) {
    const known = builtins.get(form) ?? (await db.customWord(wordId(form)))
    if (known) cards.set(form, known)
    else missing.push(form)
  }
  if (missing.length) {
    // Send only previously unknown, explicitly selected forms. Validate the entire reply before any write.
    let additions: ChatWord[] | undefined
    try {
      let text = ""
      const stream = providers.chat(
        [
          { role: "system", content: prompt },
          { role: "user", content: JSON.stringify({ words: missing }) },
        ],
        signal,
      )
      for await (const chunk of stream) {
        text += chunk
        if (text.length > 12000) return
      }
      additions = parse(text, missing)
    } catch {
      return
    }
    if (!additions) return
    for (const card of additions) cards.set(card.ru, await db.addWord(card))
  }
  return forms.map((form) => cards.get(form)!)
}
