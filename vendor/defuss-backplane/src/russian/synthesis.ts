import type { Providers, Language, Teacher } from "./providers/index.js"
import type { Mood } from "../../../../src/learning/content.js"

export type Output =
  | { type: "delta" | "partial" | "final" | "error" | "warning"; text: string }
  | { type: "done" }
  | { type: "mood"; mood: Mood }
  | Uint8Array

/** With incremental synthesis, feed each delta to the current utterance.
 * Request/response engines instead start at phrase boundaries or a short word deadline.
 * At most two in flight. A later clip can finish first but can never play first. */
export function synthesis(
  p: Providers,
  lang: Language,
  signal: AbortSignal,
  emit: (out: Output) => void,
  teacher?: Teacher,
) {
  let mood: Mood = "neutral",
    buffer = "",
    input: ReadableStreamDefaultController<string> | undefined
  let deadline: ReturnType<typeof setTimeout> | undefined
  let count = 0,
    bytes = 0,
    stopped = false,
    first = true
  let tail = Promise.resolve(),
    previous = tail
  function submit(clip: () => AsyncIterable<Uint8Array>) {
    if (stopped || signal.aborted) return
    if (++count > 40) {
      stopped = true
      emit({ type: "warning", text: "Speech fragment limit reached." })
      return
    }
    const ready = previous,
      before = tail,
      tone = mood
    previous = tail
    tail = (async () => {
      await ready
      if (signal.aborted || stopped) return
      const queued: Uint8Array[] = []
      let playing = false
      const go = before.then(() => {
        if (stopped || signal.aborted) return
        playing = true
        emit({ type: "mood", mood: tone })
        for (const frame of queued) emit(frame)
        queued.length = 0
      })
      try {
        for await (const part of clip()) {
          if (signal.aborted || stopped) return
          if ((bytes += part.length) > 4_320_000) throw new Error("Speech limit reached.")
          if (playing) emit(part)
          else queued.push(part)
        }
      } catch {
        await go
        if (!signal.aborted && !stopped) {
          stopped = true
          emit({ type: "warning", text: "Speech synthesis failed. Check the TTS provider." })
        }
      }
      await go
    })()
  }
  function flush() {
    clearTimeout(deadline)
    deadline = undefined
    if (input) {
      try {
        input.close()
      } catch {
        /* Already cancelled by upstream. */
      }
      input = undefined
    }
    const text = buffer.trim()
    buffer = ""
    const voiceLang = /\p{Script=Cyrillic}/u.test(text) ? "ru" : lang
    if (text) {
      first = false
      submit(() => p.tts(text, voiceLang, signal, teacher))
    }
  }
  signal.addEventListener(
    "abort",
    () => {
      stopped = true
      flush()
    },
    { once: true },
  )
  function write(text: string) {
    if (stopped || signal.aborted || !p.status.ttsReady) return
    if (p.ttsStream) {
      if (!input && !text.trim()) return
      if (!input) {
        const stream = new ReadableStream<string>({
          start(controller) {
            input = controller
          },
        })
        const voiceLang = /\p{Script=Latin}/u.test(text) ? lang : "ru"
        submit(() => p.ttsStream!(stream, voiceLang, signal, teacher))
      }
      input!.enqueue(text)
      return
    }
    buffer += text
    if (
      /[.!?…\n]\s*$/u.test(buffer) ||
      (/[,;:]\s*$/u.test(buffer) && buffer.length >= 10) ||
      (buffer.length >= (first ? 32 : 90) && /\s$/u.test(buffer))
    )
      flush()
    else if (!deadline && buffer.trim())
      deadline = setTimeout(
        () => {
          deadline = undefined
          // Leave the unfinished last word for a later delta.
          const i = buffer.lastIndexOf(" ")
          if (i > 0) {
            const rest = buffer.slice(i + 1)
            buffer = buffer.slice(0, i)
            flush()
            buffer = rest
          }
        },
        first ? 155 : 340,
      )
  }
  return {
    write,
    tone(next: Mood) {
      flush()
      mood = next
    },
    async end() {
      flush()
      await tail
    },
  }
}
