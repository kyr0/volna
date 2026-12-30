import type { BrowserTTS, Progress } from "../../vendor/speech/lib/nano"
import type { Teacher } from "../learning/dialogue"
import type { Mood } from "../learning/content"
import { identify, type Language } from "./language"

type Library = typeof import("../../vendor/speech/lib/nano")
let module: Promise<Library> | undefined, instance: BrowserTTS | undefined
export function speechLibrary() {
  return (module ??= (import(new URL("tts/nano.js", document.baseURI).href) as Promise<Library>).catch(
    (error) => {
      module = undefined
      throw error
    },
  ))
}
export const voiceKey = (teacher: Teacher, language: Language) => "volna:voice:" + teacher + ":" + language
export async function synthesize(
  text: string,
  teacher: Teacher,
  signal: AbortSignal,
  onProgress: (event: Progress) => void,
  language?: Language,
) {
  const [lib, lang] = await Promise.all([speechLibrary(), language ?? identify(text)])
  signal.throwIfAborted()
  if (!lang) throw new Error("Unidentified speech")
  const voice = localStorage.getItem(voiceKey(teacher, lang))
  const selection =
    voice && lib.voices[lang].includes(voice)
      ? { voice }
      : { speaker: teacher === "anya" ? ("F" as const) : ("M" as const) }
  instance ??= new lib.BrowserTTS()
  return instance.synthesize(text, { language: lang, ...selection, signal, onProgress })
}

// BrowserTTS accepts complete phrases. Consume cumulative prefixes but enqueue
// each sentence once, as soon as its boundary is stable.
export class Sentences {
  private sent = ""
  private mood?: Mood
  constructor(private submit: (text: string, mood: Mood) => void) {}
  tone(mood: Mood) {
    this.mood = mood
  }
  update(text: string, final = false) {
    if (!text.startsWith(this.sent)) return
    let rest = text.slice(this.sent.length)
    while (rest) {
      const punctuation = rest.match(/^.*?[.!?…]+[»”"]?(?=\s|$)/su)?.[0]
      let phrase = punctuation ?? (final ? rest : "")
      if (phrase.length > 560 || (!phrase && rest.length > 560)) {
        const part = rest.slice(0, 560)
        phrase = part.slice(0, part.lastIndexOf(" ") > 0 ? part.lastIndexOf(" ") : 560)
      }
      if (!phrase) break
      this.sent += phrase
      rest = rest.slice(phrase.length)
      if (!/\p{L}/u.test(phrase)) continue
      this.submit(
        phrase.trim(),
        this.mood ?? (phrase.includes("?") ? "curious" : phrase.includes("!") ? "happy" : "neutral"),
      )
      this.mood = undefined
    }
  }
}
