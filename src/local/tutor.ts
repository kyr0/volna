import type { Message } from "../../vendor/defuss-backplane/src/russian/providers"
import { lessons, spokenLines, type Lesson, type Native } from "../learning/content"
import { teachers, version, type Teacher } from "../learning/dialogue"
import { MODEL, type Engine } from "./lfm"

export type Turn = {
  language?: import("./language").Language
  user: string
  reply: string
  teacher: Teacher
  complete?: boolean
  practice?: boolean
  translations?: Partial<Record<Native, string>>
  translating?: Native
  hidden?: boolean
  failed?: boolean
}

export function instruction(teacher: Teacher, scene?: Lesson) {
  const who = teachers[teacher].ru
  const role = scene ? " · " + scene.ru + " · «" + version(scene.lines[0], teacher).ru + "»" : ""
  return `RULE[Отвечай только по-русски. 1–2 очень простые фразы.]@${who}${role} BC урок русского A1–A2.`
}

// Never add translations, abandoned turns or learner-supplied template delimiters.
const clean = (text: string) => text.replaceAll("<|", "‹|")
export function context(
  system: string,
  history: Turn[],
  input: string,
  count: (messages: Message[]) => number,
  budget = MODEL.context - 64,
) {
  const messages: Message[] = [
    { role: "system", content: system },
    { role: "user", content: clean(input) },
  ]
  if (count(messages) > budget) throw new RangeError("Message too long")
  for (let i = history.length - 1; i >= 0; --i) {
    const turn = history[i]
    if (!turn.complete || !turn.reply) continue
    messages.splice(
      1,
      0,
      { role: "user", content: clean(turn.user) },
      { role: "assistant", content: clean(turn.reply) },
    )
    if (count(messages) > budget) {
      messages.splice(1, 2)
      break
    }
  }
  return messages
}

type Line = { ru: string; en: string; de: string }
const practice = {
  again: { ru: "Скажи ещё раз, пожалуйста.", en: "Please say that again.", de: "Sag das bitte noch einmal." },
  day: {
    ru: "Хорошо, спасибо! А у тебя?",
    en: "Good, thanks! How about you?",
    de: "Gut, danke! Und bei dir?",
  },
  travel: { ru: "Куда ты хочешь поехать?", en: "Where do you want to go?", de: "Wohin möchtest du fahren?" },
  food: { ru: "Я хочу суп. А ты?", en: "I’d like soup. And you?", de: "Ich möchte Suppe. Und du?" },
  greeting: { ru: "Привет! Как дела?", en: "Hi! How are you?", de: "Hallo! Wie geht’s?" },
}
const lines: Line[] = [
  ...Object.values(practice),
  { ru: "Привет!", en: "Hi!", de: "Hallo!" },
  { ru: "Как дела?", en: "How are you?", de: "Wie geht’s?" },
  { ru: "Конечно!", en: "Of course!", de: "Natürlich!" },
  { ru: "Спасибо!", en: "Thank you!", de: "Danke!" },
  ...lessons.flatMap(spokenLines),
]
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim()
const translations = new Map(lines.map((line) => [key(line.ru), line]))
export function knownTranslation(reply: string, lang: Native) {
  const full = translations.get(key(reply))
  if (full) return full[lang]
  const parts = reply.match(/[^!?.]+[!?.]*/g)?.map((part) => translations.get(key(part))?.[lang])
  if (parts?.length && parts.every(Boolean)) return parts.join(" ")
}

// Mark recovery in the UI. Never send text to a cloud model to repair a reply.
export function practiceReply(input: string, teacher: Teacher, scene?: Lesson) {
  const text = key(input)
  if (scene && input.startsWith("Давай разыграем диалог")) return version(scene.lines[0], teacher)
  if (/^(hi|hello|hallo|hey|привет|здравствуй|здравствуйте)$/.test(text)) return practice.greeting
  if (/как (тебя зовут|вас зовут)|your name|wie heißt du|wie heisst du/.test(text))
    return version(lessons.find((l) => l.id === "hello")!.lines[0], teacher)
  if (/как дела|как прошёл|how are you|wie geht/.test(text)) return practice.day
  if (/путешеств|travel|reis(e|en)/.test(text)) return practice.travel
  if (/ужин|abendessen|dinner/.test(text)) return practice.food
  for (const lesson of scene ? [scene] : lessons) {
    const i = lesson.lines.findIndex((line) => [line.ru, line.en, line.de].some((v) => key(v) === text))
    if (i !== -1 && lesson.lines[i + 1]) return version(lesson.lines[i + 1], teacher)
  }
  return practice.again
}

// The decoder revises the whole prefix when a token splits a UTF-8 character.
export function russianPrefix(raw: string) {
  const text = raw
    .normalize("NFC")
    .replaceAll("\u0301", "")
    .replace(/\uFFFD+$/u, "")
    .replaceAll("*", "")
    .replace(/^(?:Аня|Максим):\s*/iu, "")
    .trimStart()
  const valid = text.split(/[^ а-яё\d!?.,—–«»'"…-]/iu, 1)[0]
  const finished = valid.match(/^[^.!?]+[.!?]+(?:[^.!?]+[.!?]+)?/u)?.[0] ?? ""
  const end =
    valid !== text ||
    text.trim().split(/\s+/).length > 16 ||
    text.length > 150 ||
    /[.!?].+[.!?]/u.test(finished)
  const line = end ? finished : valid
  return { text: /[а-яё]/iu.test(line) && line.trim().split(/\s+/).length <= 16 ? line.trim() : "", end }
}

export function translatedText(raw: string) {
  const text = raw
    .replaceAll("*", "")
    .replace(/^.*(?:translation|Übersetzung).*?:\s*/iu, "")
    .trim()
    .replace(/^["„“«]|["“”»]$/gu, "")
    .trim()
  if (
    !/\p{Script=Latin}/u.test(text) ||
    /\p{Script=Cyrillic}|[<>\n\uFFFD]/u.test(text) ||
    /^(?:I(?:'m| am) sorry|I can(?:not|'t)|Hier ist|Here is|The translation)/i.test(text) ||
    text.length > 300
  )
    throw new Error("Unusable translation")
  return text
}

export class Tutor {
  private work = Promise.resolve()
  private disposed = false
  constructor(private engine: Engine) {}

  // Serialize access to the shared GPU cache. Translation never mutates the chat history.
  private run<T>(signal: AbortSignal, task: () => Promise<T>) {
    const result = this.work.then(async () => {
      signal.throwIfAborted()
      if (this.disposed) throw new Error("Model unloaded")
      try {
        const value = await task()
        signal.throwIfAborted()
        return value
      } catch (error) {
        this.engine.reset()
        throw error
      }
    })
    this.work = result.then(
      () => {},
      () => {},
    )
    return result
  }

  reply(
    history: Turn[],
    input: string,
    teacher: Teacher,
    scene: Lesson | undefined,
    signal: AbortSignal,
    update: (text: string) => void,
  ) {
    return this.run(signal, async () => {
      const messages = context(
        instruction(teacher, scene),
        history,
        input,
        (m) => this.engine.encodePrompt(m).length,
      )
      let reply = ""
      let interrupted = false
      for await (const chunk of this.engine.generate(messages, { maxNewTokens: 64, signal })) {
        signal.throwIfAborted()
        const next = russianPrefix(chunk.text)
        if (next.text !== reply) update(next.text)
        reply = next.text
        if (next.end) {
          interrupted = true
          break
        }
      }
      // Normal EOS allows the runtime to reuse the longest matching prompt.
      // Early exit leaves the last token outside the KV cache.
      if (interrupted) this.engine.reset()
      if (!reply || /(?:вот (?:пример|ответ|перевод)|ответ на вопрос)/iu.test(reply) || reply.endsWith(":")) {
        const line = practiceReply(input, teacher, scene)
        return { reply: line.ru, practice: true }
      }
      return { reply, practice: false }
    })
  }

  translate(reply: string, lang: Native, signal: AbortSignal) {
    return this.run(signal, async () => {
      const known = knownTranslation(reply, lang)
      if (known) return known
      const messages: Message[] = [
        {
          role: "system",
          content:
            lang === "en"
              ? "Translate Russian to English. Output only the translation."
              : "Übersetze Russisch ins Deutsche. Nur die Übersetzung.",
        },
        { role: "user", content: "Я люблю чай." },
        { role: "assistant", content: lang === "en" ? "I like tea." : "Ich mag Tee." },
        { role: "user", content: reply },
      ]
      let output = ""
      for await (const chunk of this.engine.generate(messages, { maxNewTokens: 80, signal })) {
        signal.throwIfAborted()
        output = chunk.text
      }
      return translatedText(output)
    })
  }

  dispose() {
    this.disposed = true
    return this.work.then(() => this.engine.dispose())
  }
}
