export type Env = Record<string, string | undefined>
export const browser = typeof window !== "undefined" || typeof Bun === "undefined"
export interface Endpoint {
  model: string
  url: URL
  key: string
  ready: boolean
}

// Only these native endpoints accept a credential without a custom WS header.
export function browserAuth(url: URL, eleven: boolean) {
  return (
    url.protocol === "wss:" &&
    (eleven
      ? url.host === "api.elevenlabs.io" && url.pathname.startsWith("/v1/text-to-speech/")
      : url.host === "api.openai.com" && url.pathname === "/v1/realtime")
  )
}

export function configure(env: Env) {
  function endpoint(name: "ASR" | "TTS" | "LLM", http: boolean, defaultUrl: string, model: string): Endpoint {
    const raw = env[name + "_URL"]?.trim() || defaultUrl
    let url: URL
    try {
      url = new URL(raw)
      if (
        url.username ||
        url.password ||
        url.hash ||
        !(http ? ["http:", "https:"] : ["ws:", "wss:"]).includes(url.protocol)
      )
        throw new Error()
    } catch {
      throw new Error(
        `Set ${name}_URL to a full ${http ? "HTTP(S)" : "WS(S)"} endpoint without credentials or fragment.`,
      )
    }
    const openAI = url.host === "api.openai.com"
    const hosted = openAI || url.host === "api.elevenlabs.io"
    if (hosted && !["https:", "wss:"].includes(url.protocol)) throw new Error(`Use TLS for ${name}_URL.`)
    // Never forward an OpenAI key to a custom endpoint implicitly.
    const key = env[name + "_API_KEY"]?.trim() || (openAI ? env.OPENAI_API_KEY?.trim() : "") || ""
    if (/\s/.test(key)) throw new Error(`Invalid ${name} API key.`)
    if (browser) {
      if (
        ["http:", "ws:"].includes(url.protocol) &&
        !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
      )
        throw new Error("Use HTTPS or WSS for remote " + name + " endpoints.")
      for (const field of url.searchParams.keys()) {
        if (
          /^(?:.*[-_])?(?:key|token|secret|signature|authorization|auth|password|credential|apikey)$/i.test(
            field,
          )
        )
          throw new Error("Keep credentials out of " + name + "_URL.")
      }
      if (!http && key && !browserAuth(url, name === "TTS" && output === "elevenlabs"))
        throw new Error(name + " WebSocket headers require the Bun server. Use HTTP or a keyless socket.")
    }
    return { url, model: env[name + "_MODEL"]?.trim() || model, key, ready: !hosted || Boolean(key) }
  }

  const input = env.ASR_DRIVER?.trim() || "realtime"
  const output = env.TTS_DRIVER?.trim() || "realtime"
  if (!["http", "ws", "realtime"].includes(input)) throw new Error("Invalid ASR_DRIVER.")
  if (!["http", "ws", "realtime", "elevenlabs"].includes(output)) throw new Error("Invalid TTS_DRIVER.")
  const asr = {
    ...endpoint(
      "ASR",
      input === "http",
      input === "http"
        ? "https://api.openai.com/v1/audio/transcriptions"
        : input === "realtime"
          ? "wss://api.openai.com/v1/realtime?intent=transcription"
          : "",
      input === "http" ? "gpt-transcribe" : "gpt-live-transcribe",
    ),
    driver: input,
  }
  if (input === "realtime") asr.url.searchParams.set("intent", "transcription")

  const chat = endpoint("LLM", true, "https://api.openai.com/v1/chat/completions", "gpt-5.4-mini")
  const voice = env.TTS_VOICE?.trim() || (output === "http" ? "nova" : output === "elevenlabs" ? "" : "marin")
  if (!voice) throw new Error("Set TTS_VOICE to an ElevenLabs voice ID.")
  const tts = {
    ...endpoint(
      "TTS",
      output === "http",
      output === "http"
        ? "https://api.openai.com/v1/audio/speech"
        : output === "realtime"
          ? "wss://api.openai.com/v1/realtime"
          : output === "elevenlabs"
            ? `wss://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/stream-input`
            : "",
      output === "http"
        ? "gpt-4o-mini-tts"
        : output === "elevenlabs"
          ? "eleven_flash_v2_5"
          : "gpt-realtime-2.1-mini",
    ),
    driver: output,
    voice,
  }
  if (output === "realtime") tts.url.searchParams.set("model", tts.model)
  const hosted = tts.url.host === "api.openai.com"
  const alternate =
    env.TTS_VOICE_MAXIM?.trim() ||
    (hosted && output === "http" ? "onyx" : hosted && output === "realtime" ? "cedar" : voice)
  const maxim = { ...tts, voice: alternate, url: new URL(tts.url) }
  // ElevenLabs selects its voice through a path segment rather than a message.
  if (output === "elevenlabs" && alternate !== voice) {
    if (!/\/[^/]+\/stream-input\/?$/.test(maxim.url.pathname))
      throw new Error("Set TTS_URL to a voice ID followed by /stream-input for TTS_VOICE_MAXIM.")
    maxim.url.pathname = maxim.url.pathname.replace(
      /\/[^/]+(\/stream-input\/?)$/,
      (_, suffix) => "/" + encodeURIComponent(alternate) + suffix,
    )
  }
  return { asr, chat, tts, maxim }
}
export type Configuration = ReturnType<typeof configure>
