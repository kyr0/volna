# Speech and chat providers

## Choose which data leaves the device

TinyASR and Vanya / Kitten are the default voice engines. On-device chat uses only local speech. API chat with local voice sends transcript text including partials to the chat provider. Select **ASR · API** to send microphone PCM to a configured recognizer. **TTS · API** sends phrases to the speech provider. Model downloads come directly from Hugging Face in the browser.

On Volna's voice channel, `start` with `browserASR: true` accepts `transcript` messages with the same `id`, `text`, ISO2 `language` and `final` flag. `browserTTS: true` keeps response text and mood events but suppresses server-side speech. Existing clients can still request the complete server pipeline by omitting these flags.

## Browser connections

In a static build, Settings accepts a shared key for the OpenAI hostname or separate service keys. HTTP uses the operations below and needs CORS support for POST, OPTIONS, Authorization and Content-Type from your site. The chat response must be an SSE stream. OpenAI Realtime uses the native WebSocket subprotocol. Generic sockets use the keyless protocol below. Choose HTTPS and WSS for remote services. Only loopback addresses can use HTTP or WS. Availability depends on browser network policy and provider authentication.

Do not deploy permanent account keys in a frontend bundle. [OpenAI's security guidance](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) recommends keeping them on a server. A browser cannot send arbitrary WebSocket authorization headers. For custom headers or private credentials, run Bun.

[AssemblyAI browser streaming](https://www.assemblyai.com/docs/streaming/getting-started/transcribe-streaming-audio) has its own protocol and uses short-lived tokens. A trusted service must issue them. Its native endpoint needs an adapter to the generic socket protocol described below.

## Bun setup

Copy `.env.example` to `.env` and set `OPENAI_API_KEY` for the default stack. Restart Bun after editing. Settings stay on the server. A single service may be configured independently. The readiness indicators report configuration, so a successful authenticated request is still needed to check access and model availability.

| Function | Default driver and model | Wire format |
| --- | --- | --- |
| Russian speech recognition | `ASR_DRIVER=realtime`, `gpt-live-transcribe` | [OpenAI Realtime transcription](https://developers.openai.com/api/docs/guides/realtime-transcription) with Russian hint, low delay, manual commit |
| Tutor | `LLM_MODEL=gpt-5.4-mini` | [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create), `stream: true`, UTF-8 SSE |
| Russian, German and English speech | `TTS_DRIVER=realtime`, `gpt-realtime-2.1-mini`, voice `marin` | [OpenAI scripted speech](https://developers.openai.com/api/docs/guides/text-to-speech), `response.create` per phrase and streaming audio deltas |

The server accepts full operation URLs in `ASR_URL`, `LLM_URL` and `TTS_URL`. Set `ASR_MODEL`, `LLM_MODEL`, `TTS_MODEL` and `TTS_VOICE` to override the selected drivers' defaults. `ASR_API_KEY`, `LLM_API_KEY` and `TTS_API_KEY` set separate bearer tokens. ElevenLabs uses the `xi-api-key` header. The shared OpenAI key is only used with the OpenAI API host. Leave keys empty for an unauthenticated loopback service. Use HTTPS or WSS for remote endpoints. Keep credentials out of URLs.

## Teacher voices

`TTS_VOICE` selects Anya's live voice. `TTS_VOICE_MAXIM` selects Maxim's. On the OpenAI API host the defaults are `marin` and `cedar` for [Realtime](https://developers.openai.com/api/docs/guides/realtime-conversations) or `nova` and `onyx` for [HTTP speech](https://developers.openai.com/api/docs/guides/text-to-speech). On other hosts both teachers use the same voice until you set `TTS_VOICE_MAXIM` to an ID from that provider. With ElevenLabs the second ID replaces the voice segment before `/stream-input`. The selection applies to live playback and chat in every language.

Each `/voice` command of type `speak`, `chat` or `start` accepts `teacher` as `anya` or `maxim`. Omit it for Anya. The server chooses from its own voice IDs. Changing teachers keeps the conversation history.

## Streaming behavior

The Realtime transcription adapter opens a socket per utterance. It queues PCM until the provider acknowledges the session, submits audio during speech and emits each partial hypothesis. Browser endpointing triggers the manual commit. The final transcript can revise earlier guesses. Some compatible models only emit text after commit. Speculative requests can consume billable tokens even when cancelled.

Chat Completions accepts a fixed prompt per request. A changed hypothesis requires a new request. Both OpenAI speech protocols likewise accept a fixed text segment per synthesis request. The app can stream earlier phrases while later text is still arriving. Use `ws` or `elevenlabs` for TTS providers that can accept new text on an existing socket. A provider may still buffer text internally. Realtime speech uses a generative model and may deviate from the requested wording.

Audio is mono signed 16-bit little-endian PCM at 24,000 Hz at the provider boundary. Each ASR turn and synthesis operation permits up to 90 seconds of audio. The HTTP request deadline is 45 seconds. WebSocket connections have 12 seconds to open and 110 seconds total after opening. Cancellation aborts active HTTP calls and closes sockets. Remote services receive their respective audio, text or prompt data and may apply their own retention policies.

## OpenAI-compatible local endpoints

For example, given three servers exposing the following operations and model aliases, use this configuration. Replace the model names and voice with IDs your servers advertise.

```dotenv
ASR_DRIVER=http
ASR_URL=http://127.0.0.1:8001/v1/audio/transcriptions
ASR_MODEL=large-v3-turbo
LLM_URL=http://127.0.0.1:8000/v1/chat/completions
LLM_MODEL=tutor
TTS_DRIVER=http
TTS_URL=http://127.0.0.1:8002/v1/audio/speech
TTS_MODEL=multilingual
TTS_VOICE=anna
```

- `ASR_DRIVER=http` sends WAV in multipart `file` and requests Russian transcription for exercises. Free chat omits the single-language hint for HTTP and Realtime. It expects JSON with a `text` field. The first speculative snapshot starts at 750 ms of audio. Subsequent uploads coalesce while one is in flight. End-of-speech preempts drafts immediately. Repeated transcription of the growing prefix increases processing and cost, so prefer a live adapter for long turns.
- `TTS_DRIVER=http` posts `model`, `voice`, `input` and `response_format: "pcm"`. Its response must contain headerless PCM at the rate above. This path relies on the voice recognizing the language from text. The [OpenAI deprecation schedule](https://developers.openai.com/api/docs/deprecations) lists 6 January 2027 for hosted `gpt-4o-mini-tts`. The app uses that protocol for compatibility with existing speech endpoints. The default Realtime driver uses a separate model.

## ElevenLabs streaming input

Set `TTS_DRIVER=elevenlabs`, `TTS_API_KEY` and the voice ID in `TTS_VOICE`. Leave `TTS_URL` blank to derive the [stream-input endpoint](https://elevenlabs.io/docs/api-reference/text-to-speech/v-1-text-to-speech-voice-id-stream-input). The adapter requests `pcm_24000` and defaults to `eleven_flash_v2_5`. It forwards text increments on the same socket, then flushes with an empty string. The provider controls synthesis buffering.

## Custom WebSocket wire contracts

In multilingual free chat the ASR start message replaces `"language":"ru"` with `"languages":["de","en","ru"]`.

Set `ASR_DRIVER=ws` or `TTS_DRIVER=ws` and the corresponding full WS(S) URL. These are app-specific protocols for connecting a local server or a bridge to another vendor. Each connection carries one operation. Send UTF-8 JSON text frames for control and binary frames for PCM. Close the connection to cancel. A JSON error frame with `type` set to `error` terminates the operation. Do not send secrets or raw exception messages in error frames.

| Operation | From Bun to provider | From provider to Bun |
| --- | --- | --- |
| ASR | `{"type":"start","language":"ru","model":"asr","sampleRate":24000,"format":"pcm_s16le","channels":1}`, then binary PCM, then `{"type":"end"}` | Zero or more entire revised hypotheses such as `{"type":"partial","text":"Как"}` and, after end, one `{"type":"final","text":"Как дела?"}` |
| TTS | `{"type":"start","language":"ru","voice":"anna","model":"tts","sampleRate":24000,"channels":1,"format":"pcm_s16le"}`, increments such as `{"type":"text","text":"Как "}` and `{"type":"text","text":"дела?"}`, then `{"type":"end"}` | Binary PCM as soon as available, then `{"type":"done"}` |

For incompatible transports or sample rates implement the `Providers` interface in `vendor/defuss-backplane/src/russian/providers/index.ts`. Preserve the abort signal and convert to the PCM contract at that boundary. Run `bun test ./test/providers.test.ts` for executable examples using isolated loopback servers. These tests cover protocol behavior and cancellation. They do not measure Russian transcription quality, voice fidelity or network latency.
