import type { Language } from "../local/language"
import type { Teacher } from "../learning/dialogue"
import type { Mood } from "../learning/content"
import { voice } from "../runtime"

// Speech has its own channel so that routing the first sentence to a voice
// cannot interrupt generation of the second, or reset the LLM's history.
export async function readViaAPI(
  text: string,
  lang: Language,
  teacher: Teacher,
  mood: Mood,
  signal: AbortSignal,
  play: (samples: Int16Array) => void,
) {
  signal.throwIfAborted()
  const done = Promise.withResolvers<void>()
  const channel = voice(
    (event) => {
      if (event.type === "done") done.resolve()
      if (event.type === "error") done.reject(new Error("Speech unavailable"))
    },
    (_, samples) => {
      if (!signal.aborted) play(samples)
    },
    () => done.reject(new Error("Voice connection lost")),
  )
  const cancel = () => {
    channel.send({ type: "cancel", id: 1 })
    done.reject(signal.reason)
  }
  signal.addEventListener("abort", cancel, { once: true })
  const timer = setTimeout(() => done.reject(new Error("Speech timeout")), 90000)
  try {
    await Promise.race([channel.ready(), done.promise])
    signal.throwIfAborted()
    channel.send({ type: "speak", id: 1, lang, text, teacher, mood })
    await done.promise
  } finally {
    clearTimeout(timer)
    signal.removeEventListener("abort", cancel)
    channel.close()
  }
}
