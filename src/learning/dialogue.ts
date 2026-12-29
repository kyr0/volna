import type { Lesson, Phrase } from "./scene"
import { speechMatches } from "./token"

export type Teacher = "anya" | "maxim"
export const teachers = {
  anya: { en: "Anya", de: "Anja", ru: "Аня", model: "tutor", poster: "poster" },
  maxim: { en: "Maxim", de: "Maxim", ru: "Максим", model: "male", poster: "male" },
}
export const greeting = {
  id: "hello-l0-maxim",
  ru: "Привет, я Максим!",
  en: "Hi, I’m Maxim!",
  de: "Hallo, ich bin Maxim!",
}
export function version(p: Phrase, teacher: Teacher) {
  return p.id === "hello-l0" && teacher === "maxim" ? { ...p, ...greeting } : p
}

export type Reply = {
  line: number
  text: string
  audio?: Int16Array[]
  matched: boolean
  accepted: boolean
}

/** The cursor belongs to the conversation. Replaying a bubble never advances it. */
export class Dialogue {
  replies: Reply[] = []
  turn = 0
  draft = ""
  constructor(readonly lesson: Lesson) {}
  get finished() {
    return this.turn >= this.lesson.lines.length
  }
  get expected(): Phrase | undefined {
    return this.lesson.lines[this.turn + 1]
  }
  get lastVisible() {
    return Math.min(this.turn + 1, this.lesson.lines.length - 1)
  }
  get retry() {
    return this.replies.at(-1)?.line === this.turn + 1
  }
  answer(text: string, audio?: Int16Array[]) {
    const expected = this.expected
    text = text.trim()
    if (!expected || (!text && !audio?.length)) return false
    const matched = speechMatches(text, expected.ru)
    this.replies.push({ line: this.turn + 1, text, audio, matched, accepted: matched })
    this.draft = ""
    if (matched) this.turn += 2
    return matched
  }
  accept() {
    const last = this.replies.at(-1)
    if (!last || !this.retry || this.finished) return false
    last.accepted = true
    this.turn += 2
    this.draft = ""
    return true
  }
}

export function clip(p: Phrase, lang: "en" | "de" | "ru", teacher: Teacher = "anya") {
  if (lang === "ru" && p.id === greeting.id) return p.id + ".mp3"
  const suffix = lang === "ru" && teacher === "maxim" && p.id !== "hello-l0" ? "maxim" : lang
  return p.id + "-" + suffix + ".mp3"
}
