# Architecture

The browser owns microphone permission, voice detection, interruption and playback. In server mode the Bun process owns provider credentials, turn orchestration and the review database. Local interruption stops scheduled audio before a network round trip. A cancelled turn can no longer enqueue PCM or commit a speculative answer.

## Browser

The UI uses semantic defuss-shadcn components and a local token theme. defuss-query handles selections and events. defuss-morph updates the controls and transcript while the 3D renderer retains its canvas. Keyed SVGs keep icons in the SVG namespace through changes in shape.

A microphone AudioWorklet feeds a windowed-sinc resampler. Every 32 ms it sends aligned 512-sample frames at 16 kHz to Silero through defuss-vad and 768 samples at 24 kHz to the capture gate. The app serves the WASM runtime. The browser downloads Silero weights from Hugging Face on first use and verifies the SHA-256 even on cache hits. A confirmed onset stops playback first, then sends up to 288 ms of pre-roll followed by speech. By default, sixteen quiet frames close the turn after 512 ms. The learner can select ten or twenty-five frames instead. Browser echo cancellation, noise suppression and automatic gain are requested. A recording made for imitation without ASR stays in the browser.

The player schedules mono PCM and decoded lesson clips on one AudioContext. Each mood takes effect at the scheduled start of its clip. Four continuously blended visemes follow the energy and frequency balance of playing audio. They are acoustic estimates. Seven facial poses also drive brows, eyes and head motion. Software renderers skip idle movement. Replaying a learner recording skips the tutor analyser.

## Browser speech

The gate retains both sample rates through pre-roll. TinyASR uses normalized 16 kHz frames. The optional provider and local replay use the 24 kHz samples. Models and detector initialization precede opening the microphone. Each onset starts a fresh utterance in the prepared workers. A turn ID and cancellation signal fence off late events.

TinyASR needs a language before decoding. In free chat, three workers decode the same speech with Russian, English and German prompts. The English and Russian workers share a cached model download. The ranker combines the mean emitted token log probability with 0.25 times the log of the defuss-lid score multiplied by a language prior. The Russian decoder gets a 5∶1 prior over each alternative for Cyrillic output, a bonus of about 0.402 in the combined score. An isolated Russian word in the built-in vocabulary gets a further 4× weight to resolve short homophones. These are tuning parameters, not measured frequencies. The Russian-only mode runs one worker and bypasses ranking. These scores are heuristic, especially for short clips. Empty, tied or unidentifiable results request another attempt. Russian exercises run just one decoder. Typed messages and provider transcripts use text detection. The UI language is independent of speech recognition.

A partial can start a speculative chat completion. On-device chat reuses it if the final transcript agrees and discards it otherwise. A sentence buffer consumes cumulative response text once, queues complete sentences in order and flushes the tail at completion. Local speech uses a worker with its own matching ONNX Runtime. Known lesson and translation languages bypass inference. Generated sentences use the verified three-language defuss-lid pack. An unidentified sentence never silently switches to the interface language. The optional API voice runs a separate speak operation per sentence, preserving chat history. PCM from either route goes through the avatar player. Interruption aborts active work and invalidates queued playback.

## On-device chat

The local tutor runs in the browser in both builds. A user action starts the download. The loader pins both Hugging Face revisions, verifies the runtime script with SHA-256 before importing it from a Blob and uses the runtime's GGUF reader and Cache Storage. Loading requires WebGPU. The client never switches to a provider on error. Local messages, translations and unsent drafts stay out of provider requests.

The tutor measures the prompt with the model tokenizer. It keeps recent complete turns within 2,048 tokens, reserving 64 for the reply. Each decoded prefix replaces the previous text to handle split UTF-8 characters. The client stops at two sentences or an unexpected script and marks prepared recovery phrases. For translations it checks the phrasebook first, then asks the model in a separate context. Generation and translation share one GPU queue. A new turn cancels a pending translation.

## Conversation state

The [defuss-shadcn Session](https://shadcn.defuss.org/chat/session.html) contains Message and Bubble rows. The Dialogue cursor identifies the latest teacher line. Playback has a separate cursor, bounded by the current suggestion. Typed replies and final transcripts share a comparison with that suggestion. A spoken reply retains its own PCM samples in memory. Partial transcripts and audio replays cannot advance the lesson. Selecting a different teacher cancels current audio and releases the previous renderer.

## Static deployment

The static build runs the vendored turn controller inside the browser. The direct transport passes local events and PCM buffers to the same controller that Bun uses. A defuss-db worker stores reviews and custom phrases in OPFS. Web Locks serialize database operations. The defuss-store profile separates endpoint preferences from tab credentials and ties them to a common revision. Saving provider settings reloads the document and drops in-memory conversations.

## Curriculum

All 100 dialogues share a vocabulary index. Tokenization preserves ё and internal hyphens, folds case and ignores combining stress marks. An exact match reuses the original card ID. Any other form gets a deterministic ASCII ID derived from its Cyrillic spelling. A new unindexed form fails the curriculum checks. Filters select existing cards. A grade affects the same form in every lesson. The built-in review set can reach 2,013 rows including bookmarked lines. Storage reads pages of 1,000.

Each scheduled card uses a [defuss-shadcn Questionnaire](https://shadcn.defuss.org/questionnaire/questionnaire.html) with a recall step and a rating step. The controller handles keyboard selection, native answer validation, skipping and step events. During a turn defuss-morph updates the cue and feedback in place. The controller retains its own fieldsets, current answer and focus. A new card mounts a fresh form. Questionnaire draft storage is disabled. Browser preferences include the selected method, mixed rotation index and on-screen keyboard setting.

A mixed review uses the next exercise in a repeating sequence of choice, typing and speech. Explicit ratings commit through Backplane's existing revision check. The rotation advances after a successful mixed grade. Four shuffled choices come from the selected pool, preferring similar word counts, with the full curriculum as fallback. The sampler excludes matching spellings and exact alternative translations in either language. Similar meanings may still exist. Typed text and recognized speech share the same comparison rules.

The illustrated review uses one microphone turn per attempt. It binds the recognition result to the card captured at onset. A partial hypothesis is feedback only. A final response reveals the Russian and starts reference playback. Switching cards, modes or topics cancels capture, discards the take and invalidates late replies. Without a recognizer the local endpoint triggers the same reveal. Recognition ignores capitalization, punctuation, stress, hyphen separators and the ё versus е distinction, preserving word boundaries. Only a user rating updates the schedule.

The SVG compiler places local vector drawings into illustrated backgrounds. A word card has its own file. Saved lines reuse their lesson cover. The files are served from the same origin. Rendering and search need no model connection.

The optional chat rehearsal sends a lesson ID with each typed or spoken turn. Backplane looks it up in the built-in curriculum and adds the two roles, sample conversation and expressions to the model prompt. Chat text remains in the user role. Starting a new chat clears the ID and the connection history.

## Backplane

The project vendors the [Backplane TypeScript sources](https://github.com/kyr0/defuss-backplane/tree/b474b89ea9430bd87edcb21667c8d5501936536a/src) in `vendor/defuss-backplane/src/`. The original package metadata is preserved as `upstream-package.json`. The new `russian/` service embeds the existing database and revision API directly. Its Bun entry point builds only the reachable server modules. The upstream admin console, bot RPC and external deployment tools are outside this listener.

The listener exposes the built assets, `GET /api/state`, `POST /api/reviews` and `/voice` over WebSocket. The browser sends JSON commands and PCM16 frames. Each response includes a monotonically increasing turn ID. For binary replies this is a four-byte little-endian prefix. Stale IDs are ignored even if a provider or the network delivers late audio.

Chat Completions takes one fixed prompt. The first nonempty hypothesis starts a request. Changed hypotheses cancel prior work and coalesce restarts to at most one every 360 ms during speech. Final corrections bypass the timer. The server parses sentence expression tags across token boundaries and strips them from speech and text. For clients requesting server-side speech, incremental synthesizers receive deltas immediately. Fixed-input synthesizers receive short word groups or complete phrases with two ordered requests in flight. Early speech and text stay private until ASR confirms their exact input. This avoids playing an answer to a discarded hypothesis. It cannot remove endpointing or provider latency.

The last ten completed exchanges live in memory per connection. Refreshing or resetting clears them. Raw audio and chat text are not persisted by the service. The review bucket stores card IDs, dates, intervals, ease, repetitions and lapses in the `volna/learner/reviews` scope. Each grade checks the caller's expected repetition count and uses a transactional revision check. A stale write returns HTTP 409. Bookmarking the same card again preserves its interval.

The optional chat vocabulary import sends up to 16 new forms per batch to `POST /api/words`. The chat provider receives a dictionary request separate from the streaming conversation. A batch must return the original forms in order with both glosses and an image cue. The server validates the batch before storing cards in `volna/learner/chatwords`. It maps the symbol to an existing local SVG. The provider cannot choose an asset URL or supply SVG markup. Known words skip inference. A retry reuses any cards already stored. The server retains requested words and meanings, without the surrounding transcript.

## Verification

The provider and turn tests use real HTTP and WebSocket listeners. Progress of one endpoint depends on an event from the next, so a pipeline that waits for the entire transcript or response cannot pass the overlap test. Separate tests check cancellation, ordering, persistence, simultaneous grades, sample alignment and local Silero inference. The browser test uses Chromium with WebGL and a Russian speech fixture. A loopback service supplies deterministic words and audio for protocol tests. These fixtures cannot establish production latency or ASR word error rate.

## Offline audio storage

Git stores the recordings in ZIP files grouped by language and lesson material. On installation, `scripts/voices.ts` restores missing MP3s to `public/voice/` from those local archives. The build copies them to `dist/public/voice/`. Locally regenerated clips take precedence and stay outside Git.
