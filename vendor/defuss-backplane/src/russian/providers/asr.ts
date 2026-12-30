import type { TranscriptionHandlers } from "./index.js"
import type { Configuration } from "./config.js"
import { channel, maxAudio, parseEvent, post, sampleRate } from "./transport.js"

type ASR = Configuration["asr"]
export function transcribe(
  cfg: ASR,
  handlers: TranscriptionHandlers,
  signal: AbortSignal,
  multilingual = false,
) {
  signal.throwIfAborted()
  if (!cfg.ready) throw new Error("ASR is not configured.")
  const cancel = new AbortController()
  const active = AbortSignal.any([signal, cancel.signal])
  const events: TranscriptionHandlers = {
    partial(text) {
      if (!active.aborted) handlers.partial(text)
    },
    final(text) {
      if (active.aborted) return
      cancel.abort()
      handlers.final(text)
    },
    error(error) {
      if (active.aborted) return
      cancel.abort()
      handlers.error(error)
    },
  }
  const recognizer =
    cfg.driver === "http"
      ? snapshots(cfg, events, active, multilingual)
      : realtime(cfg, events, active, multilingual)
  let length = 0,
    ended = false
  return {
    write(samples: Uint8Array) {
      if (active.aborted || ended || !samples.length) return
      length += samples.length
      if (samples.length % 2 || length > maxAudio)
        return events.error(new Error("ASR expects at most 90 seconds of PCM16."))
      recognizer.write(samples)
    },
    end() {
      if (active.aborted || ended) return
      ended = true
      if (!length) return events.final("")
      recognizer.end()
    },
  }
}

function realtime(cfg: ASR, events: TranscriptionHandlers, signal: AbortSignal, multilingual: boolean) {
  const standard = cfg.driver === "realtime"
  const pending: Uint8Array[] = []
  let ready = false,
    ended = false,
    hypothesis = "",
    item = ""
  const socket = channel("ASR", cfg, signal, {
    open() {
      if (!standard) {
        socket.send({
          type: "start",
          ...(multilingual ? { languages: ["de", "en", "ru"] } : { language: "ru" }),
          model: cfg.model,
          sampleRate,
          format: "pcm_s16le",
          channels: 1,
        })
        return flush()
      }
      const hints = multilingual
        ? {}
        : cfg.model.startsWith("gpt-live-transcribe")
          ? { languages: ["ru"], delay: "low" }
          : cfg.model === "gpt-transcribe"
            ? { languages: ["ru"] }
            : { language: "ru" }
      socket.send({
        type: "session.update",
        session: {
          type: "transcription",
          audio: {
            input: {
              format: { type: "audio/pcm", rate: sampleRate },
              transcription: { model: cfg.model, ...hints },
              turn_detection: null,
            },
          },
        },
      })
    },
    receive(data) {
      const evt = parseEvent(data)
      if (standard && evt.type === "session.updated") return flush()
      if (standard && evt.type === "conversation.item.input_audio_transcription.failed")
        return socket.fail("transcription failed")
      // A single, manually committed turn is permitted on this socket. Deltas may precede the commit.
      if (
        standard &&
        evt.item_id &&
        (evt.type === "input_audio_buffer.committed" ||
          evt.type?.startsWith("conversation.item.input_audio_transcription."))
      ) {
        if (item && item !== evt.item_id) return socket.fail("unexpected transcription item")
        item = evt.item_id
      }
      if (evt.type === (standard ? "conversation.item.input_audio_transcription.delta" : "partial")) {
        const part = standard ? evt.delta : evt.text
        if (typeof part !== "string") return socket.fail("invalid hypothesis")
        hypothesis = standard ? hypothesis + part : part
        if (hypothesis.length > 12_000) return socket.fail("hypothesis too long")
        events.partial(hypothesis)
      } else if (
        evt.type === (standard ? "conversation.item.input_audio_transcription.completed" : "final")
      ) {
        const text = standard ? evt.transcript : evt.text
        if (!ended || typeof text !== "string" || text.length > 12_000)
          return socket.fail("invalid final transcript")
        socket.close()
        events.final(text)
      }
    },
    fail: events.error,
  })
  function flush() {
    if (ready) return
    ready = true
    for (const pcm of pending) append(pcm)
    pending.length = 0
    if (ended) commit()
  }
  function append(pcm: Uint8Array) {
    socket.send(standard ? { type: "input_audio_buffer.append", audio: base64(pcm) } : pcm)
  }
  function commit() {
    socket.send({ type: standard ? "input_audio_buffer.commit" : "end" })
  }
  return {
    write(pcm: Uint8Array) {
      if (ready) append(pcm)
      else pending.push(new Uint8Array(pcm))
    },
    end() {
      ended = true
      if (ready) commit()
    },
  }
}

function base64(pcm: Uint8Array) {
  if (pcm.toBase64) return pcm.toBase64()
  let binary = ""
  for (let i = 0; i < pcm.length; i += 8192) binary += String.fromCharCode(...pcm.subarray(i, i + 8192))
  return btoa(binary)
}

function wave(chunks: Uint8Array<ArrayBuffer>[], length: number) {
  const header = new Uint8Array(44)
  const view = new DataView(header.buffer)
  const tag = (text: string, start: number) => header.set(new TextEncoder().encode(text), start)
  tag("RIFF", 0)
  view.setUint32(4, length + 36, true)
  tag("WAVEfmt ", 8)
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, 2 * sampleRate, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  tag("data", 36)
  view.setUint32(40, length, true)
  return new Blob([header, ...chunks], { type: "audio/wav" })
}

// Compatibility path for servers accepting only complete files. Coalesce pending snapshots.
// A final upload preempts the draft so an older result can never overwrite the final one.
function snapshots(cfg: ASR, events: TranscriptionHandlers, signal: AbortSignal, multilingual: boolean) {
  let draft: AbortController | undefined
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let length = 0,
    submitted = 0,
    ended = false
  async function submit(final: boolean) {
    if (!final && (ended || draft || length - submitted < 0.75 * 2 * sampleRate)) return
    const request = new AbortController()
    if (!final) draft = request
    submitted = length
    try {
      const form = new FormData()
      form.set("file", wave(chunks, length), "speech.wav")
      form.set("model", cfg.model)
      if (!multilingual) form.set(cfg.model === "gpt-transcribe" ? "languages[]" : "language", "ru")
      const response = await post("ASR", cfg, form, AbortSignal.any([signal, request.signal]))
      const decoder = new TextDecoder()
      let body = ""
      let size = 0
      for await (const chunk of response.body!) {
        if (request.signal.aborted || signal.aborted) return
        if ((size += chunk.byteLength) > 100_000) throw new Error()
        body += decoder.decode(chunk, { stream: true })
      }
      if (request.signal.aborted || signal.aborted) return
      const text = parseEvent(body + decoder.decode()).text
      if (typeof text !== "string" || text.length > 12_000) throw new Error()
      if (final) events.final(text)
      else events.partial(text)
    } catch (error) {
      // Short snapshots may fail even when the final file is valid.
      if (final && !signal.aborted)
        events.error(
          error instanceof Error && error.message.startsWith("ASR ")
            ? error
            : new Error("ASR returned an invalid transcript."),
        )
    } finally {
      if (!final && !signal.aborted) {
        draft = undefined
        void submit(false)
      }
    }
  }
  return {
    write(pcm: Uint8Array) {
      length += pcm.length
      chunks.push(new Uint8Array(pcm))
      void submit(false)
    },
    end() {
      ended = true
      draft?.abort()
      void submit(true)
    },
  }
}
