import { isVocabularyForm } from "../learning/content"
import type { TinyASR, Transcript } from "../../vendor/tinyasr/asr/index"
import { detector, type Language } from "./language"

type Detector = Awaited<ReturnType<typeof detector>>
type Candidate = Pick<Transcript, "text" | "lang" | "meanLogp">
type Result = { text: string; language: Language }
type Options = {
  update(text: string, language: Language): void
  progress(fraction: number): void
  error(error: Error): void
}

// TinyASR takes a language before it receives any samples. Compare language-
// conditioned hypotheses, then check the text with defuss-lid. Neither
// model's scores are calibrated across decoders, so this is a ranking only.
export function recognizeBest(candidates: Iterable<Candidate>, detect: Detector): Result | undefined {
  let best: Result | undefined
  let high = -Infinity
  for (const { text, lang, meanLogp } of candidates) {
    if (!text.trim()) continue
    const predictions = detect(text)
    const evidence = predictions.find((p) => p.language === lang)
    if (!evidence || !(evidence.probability > 0)) continue
    // Let decoder evidence dominate. Penalize greedy-only partials while
    // retaining them when the full pass stays blank on very short speech.
    // Give plausible Russian a 5:1 prior over each other language. A Russian
    // worker can emit English too, so Latin-only results get no bonus.
    // Very short turns are often isolated words from the learner's deck.
    const word = text.trim().match(/^([а-яё-]+)[.!?…]*$/iu)?.[1]
    let prior = 1
    if (lang === "ru" && /[а-яё]/iu.test(text)) prior = word && isVocabularyForm(word) ? 20 : 5
    const score = (Number.isFinite(meanLogp) ? meanLogp : -2) + 0.25 * Math.log(prior * evidence.probability)
    if (score > high) {
      // The winning score already combines speech and text. A text-only
      // reclassification loses the acoustic evidence on short greetings.
      best = { text, language: lang }
      high = score
    } else if (score === high && (text !== best?.text || lang !== best.language)) {
      best = undefined
    }
  }
  return best
}

/** One microphone session. Call prepare once, then start / push / finish at VAD boundaries. */
export class Recognizer {
  private detect?: Detector
  private workers = new Map<Language, TinyASR>()
  private partials = new Map<Language, Candidate>()
  private last?: Result
  private closed = false
  constructor(private options: Options) {}

  async prepare(language?: Language) {
    if (this.closed || this.workers.size) throw new Error("Recognizer unavailable")
    const url = new URL("asr/index.js", document.baseURI).href
    const api: typeof import("../../vendor/tinyasr/asr/index") = await import(url)
    if (!language) this.detect = await detector()
    if (this.closed) throw new DOMException("Recognition cancelled", "AbortError")
    const languages: Language[] = language ? [language] : ["ru", "en", "de"]
    const progress = languages.map(() => 0)
    try {
      await Promise.all(
        languages.map(async (lang, index) => {
          const report = (value: number) => {
            if (this.closed || progress[index] >= value) return
            progress[index] = value
            this.options.progress(progress.reduce((a, b) => a + b) / progress.length)
          }
          const worker = new api.TinyASR({
            onProgress: (p) => {
              if (p.phase === "init") report(0.95)
              else if (p.phase === "unpack") report(0.8 + (0.15 * p.loaded) / p.total)
              else if (p.total) report((0.8 * p.loaded) / p.total)
            },
            onUpdate: (result) => {
              if (result.final || this.closed) return
              this.partials.set(lang, result)
              const next = this.detect
                ? recognizeBest(this.partials.values(), this.detect)
                : { text: result.text, language: lang }
              if (next && (next.text !== this.last?.text || next.language !== this.last.language)) {
                this.last = next
                this.options.update(next.text, next.language)
              }
            },
            onError: (error) => {
              if (this.closed) return
              this.dispose()
              this.options.error(error)
            },
          })
          this.workers.set(lang, worker)
          await worker.prepare(lang)
          report(1)
        }),
      )
    } catch (error) {
      this.dispose()
      throw error
    }
  }

  async start() {
    if (!this.workers.size) throw new Error("Prepare TinyASR before capture")
    this.last = undefined
    this.partials.clear()
    await Promise.all(Array.from(this.workers, ([lang, worker]) => worker.start(lang)))
  }

  push(frame: Float32Array) {
    for (const worker of this.workers.values()) worker.push(frame)
  }

  async finish(): Promise<Result> {
    const results = await Promise.all(Array.from(this.workers.values(), (worker) => worker.finish()))
    if (this.closed) throw new DOMException("Recognition cancelled", "AbortError")
    if (results.length === 1) return { text: results[0].text, language: results[0].lang }
    const best = this.detect && recognizeBest(results, this.detect)
    if (!best) throw new DOMException("No speech matched a supported language", "NoMatchError")
    return best
  }

  dispose() {
    this.closed = true
    for (const worker of this.workers.values()) worker.dispose()
    this.workers.clear()
    this.partials.clear()
  }
}
