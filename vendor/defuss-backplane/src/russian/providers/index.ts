import { transcribe } from "./asr.js"
import { completion } from "./chat.js"
import { configure, type Env } from "./config.js"
import { speak, duplex } from "./tts.js"

export type Teacher = "anya" | "maxim"
export type Language = "ru" | "en" | "de"
export interface Message {
  role: "system" | "assistant" | "user"
  content: string
}

export interface TranscriptionHandlers {
  /** Every partial is the entire hypothesis, including any revisions. */
  partial(text: string): void
  final(text: string): void
  error(error: Error): void
}

export interface Providers {
  status: {
    asr: string
    chat: string
    tts: string
    ready: boolean
    asrReady: boolean
    chatReady: boolean
    ttsReady: boolean
  }
  /** All audio in both directions is 24 kHz mono signed PCM16 LE. */
  asr(
    handlers: TranscriptionHandlers,
    signal: AbortSignal,
    multilingual?: boolean,
  ): {
    write(samples: Uint8Array): void
    end(): void
  }
  chat(messages: Message[], signal: AbortSignal): AsyncIterable<string>
  tts(text: string, lang: Language, signal: AbortSignal, teacher?: Teacher): AsyncIterable<Uint8Array>
  /** Present only for adapters with incremental text input. */
  ttsStream?(
    text: AsyncIterable<string>,
    lang: Language,
    signal: AbortSignal,
    teacher?: Teacher,
  ): AsyncIterable<Uint8Array>
}

export function createProviders(
  env: Env = typeof window === "undefined" && typeof Bun !== "undefined" ? Bun.env : {},
): Providers {
  const { asr, chat, tts, maxim } = configure(env)
  const speaker = (teacher?: Teacher) => (teacher === "maxim" ? maxim : tts)
  return {
    status: {
      asr: asr.driver,
      chat: "openai",
      tts: tts.driver,
      asrReady: asr.ready,
      chatReady: chat.ready,
      ttsReady: tts.ready,
      ready: asr.ready && chat.ready && tts.ready,
    },
    asr: (handlers, signal, multilingual) => transcribe(asr, handlers, signal, multilingual),
    chat: (messages, signal) => completion(chat, messages, signal),
    tts: (text, lang, signal, teacher) => speak(speaker(teacher), text, lang, signal),
    ...(tts.driver === "ws" || tts.driver === "elevenlabs"
      ? {
          ttsStream: (text: AsyncIterable<string>, lang: Language, signal: AbortSignal, teacher?: Teacher) =>
            duplex(speaker(teacher), text, lang, signal),
        }
      : {}),
  }
}
