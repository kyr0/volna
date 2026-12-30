# Volna

Practice spoken Russian with Anya (Аня) or Maxim (Максим). Volna includes 100 illustrated dialogues, 1,414 illustrated cards, 980 distinct spoken word forms and 8,058 synthetic recordings. Choose a teacher on the portrait. Each has a separate 3D model, facial expressions and Russian voice. English and German translations generally share narrators.

## Run with Bun

Install [Bun](https://bun.sh/) on the machine that will run Volna. The build was tested with Bun 1.5.0 on Linux x64. From the extracted project directory, run the following commands.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [Volna](http://127.0.0.1:4318). The first command installs dependencies and unpacks the offline audio from `vendor/voices/` and `vendor/male/` into `public/voice/`. If you disable install scripts, run `bun scripts/voices.ts` before building. Existing clips stay in place. The second builds the client and server, then runs the server in the foreground. Stop with Ctrl+C. For later sessions use `bun run start`. After source changes run `bun run dev` again. Build on the target operating system since the database uses native file locking.

## Static hosting

To build for a project path such as `/volna/`, run these commands.

```sh
bun install --frozen-lockfile
bun run build:static
```

Publish only the contents of `dist/pages/`, including `.nojekyll`, to GitHub Pages or another trusted HTTPS origin. No Volna process runs on the host. Opening the files via `file://` will not work. Use a current browser with OPFS and Web Locks. Each origin and browser profile has its own deck, separate from Bun's local database. Clearing site data removes it.

External providers are optional. If enabled in **Settings**, the browser sends text or audio directly to the chosen services. They must accept browser connections. Use [the provider guide](PROVIDERS.md) for protocols and restrictions. You can practice the entire scripted curriculum without a provider by using typing, local recording and the built-in audio.

**Protect your keys.** Prefer Bun for permanent credentials. Browser keys stay in session storage by default. **Keep keys on this device** opts into localStorage. **Forget keys** clears the saved keys. Neither store protects against scripts running on the same origin. On GitHub Pages other projects under the same hostname share that origin. Use only a trusted origin, dedicated restricted credentials and low spending limits. Never put keys in the build or the repository.

## Choose a situation

Each dialogue has two named roles and six alternating turns. Every Russian turn has at most seven words. Tap **All lessons** and filter by topic, or search for a title, line or expression in Russian, English or German. Russian search accepts е in place of ё. With German selected, for example, searching for Klavier finds the piano lesson.

| Lessons | Topic | What you can practice |
| --- | --- | --- |
| 01 to 06 | First conversations | Introductions, a café, directions, a market, weekend plans, tickets |
| 07 to 20 | Children and parents | Hunger, thirst, the toilet, feeling cold, fear, sadness, anger, play, a fall, school, apologies, boundaries, permission and bedtime |
| 21 to 30 | Teen life and friends | Homework, tests, a phone charger, meeting friends, dance, gaming, a crush, making up, photo privacy and pocket money |
| 31 to 38 | Life as a couple | Waking up, work, coming home late, quiet time, dates, keys, misunderstandings and affection |
| 39 to 48 | Home and hygiene | Getting up, clothes, washing hands, teeth, showers, baths, laundry, cleaning, tidying and rubbish |
| 49 to 62 | Meals and groceries | Breakfast, lunch, dinner, tea, groceries, checkout, bakery, restaurant, payment, pizza delivery, cooking, setting the table and washing up |
| 63 to 71 | Hobbies and free time | The park, weather, relaxing, guitar, piano, television, radio, dog walks and inviting friends |
| 72 to 77 | Work and errands | Trying on clothes, sending a parcel, haircuts, office email, neighbors and asking someone to repeat a phrase |
| 78 to 92 | Transport and vacations | Bus, tram, taxi, train, metro, vacation plans, packing, flights, luggage, hotels, the beach and sightseeing |
| 93 to 100 | Health and doctor visits | Feeling ill, appointments, reception, symptoms, allergies, pharmacy, dentist and asking for help |

## Practice without credentials

- **Lessons.** The Russian title sits under the English or German heading. The conversation starts with one teacher message on the left and a suggested reply on the right. Tap either to hear it. Type in Russian and press Enter, or use the microphone. Matching the suggestion advances the scene and plays the next teacher line. The chat preserves earlier attempts. A different reply lets you try again or choose **Continue**.
- **Speech.** With ASR the chat shows your actual transcript. Replay recordings with the headphones button. Without ASR a voice message contains the recording only. The comparison checks the words, without grading pronunciation. Recordings and transcripts stay in memory until you restart or change lessons, or reload the page.
- **Vocabulary.** Tap the picture next to the lesson title to see the scene. Choose **Words** to practice the current dialogue, or **Vocabulary** to review across lessons. **All cards** opens a searchable list with audio. Bookmarked lines share their scene's illustration. Use **Words only** for single forms, including short words and the actual Russian endings you heard.
- **Audio.** Local synthesis is the default. Choose **Recordings for lessons and cards** in Settings to use the built-in clips without a voice download. You can play both roles for imitation. All tutor speech is synthetic.

## Illustrated review

The 600 original cards cover words and useful expressions. They already included 166 of the 980 distinct spoken forms. The extra 814 fill the gaps. A form such as рублей has its own card alongside the dictionary entry рубль. Identical spellings share one schedule everywhere. Images for abstract or ambiguous words serve as memory cues. Use the sentence for context.

Open **Vocabulary** and choose a practice mode. **Mixed practice** is the default. It cycles through multiple choice, typing and speaking after each saved rating. You can also keep one mode throughout a session. The browser remembers the selected mode and the next mixed exercise. All modes share the same review history.

| Mode | How to answer |
| --- | --- |
| Multiple choice | Hear the Russian prompt or any of the four choices with its speaker button. **Hide** conceals the prompt translation. Choose an answer or press 1 through 4. Press Enter or **Check answer**. |
| Typing | Type the Russian word, expression or completed example sentence. **АБВ** opens a Cyrillic keyboard. Press Enter or **Check answer**. |
| Speaking | Select **Speak now** and say the word, expression or completed example. Silero detects when you finish. The first microphone session downloads Silero from Hugging Face and caches it in the browser. With ASR, a check mark indicates a transcript match. Without ASR use **My voice** to compare your recording with the reference. |
| Reading | Read the Russian, recall the meaning and choose **Show answer**. |

The answer includes separate playback buttons for the Russian example and its English or German translation. A blank in a dialogue line helps distinguish inflections when a longer example is available. Typing and speech checks accept capitalization, punctuation and stress differences, and е for ё. Short words can be misheard. Listen to the reference, review the complete example or try speaking again.

**Show answer** also works when you cannot use a microphone or do not know the answer. A wrong or skipped written answer highlights **Again**. Only an explicit rating sets the next review. **Again**, **Hard**, **Good** and **Easy** preview the interval. Checking an answer, playing audio or changing modes never grades a card.

When upgrading, stop the old server. Keep the existing `var/volna/` directory or point `VOLNA_DATA` at its absolute path. Existing card and line IDs are unchanged.

## Free chat

### Voice in the browser

No API key is needed for local voice. After loading the local chat model, tap the microphone and wait for **Mic on**. Speak Russian, English or German. Speak over the teacher to interrupt. Headphones help prevent echo. Tap the speaker beside a reply or translation to replay it. Turn off **Read chat replies automatically** in Settings for manual playback only.

- **Voice input** defaults to TinyASR INT4 after local Silero detection. Russian lessons and vocabulary use the known Russian target. Free chat prefers Russian when the three streaming decoders and defuss-lid give close scores. Select **TinyASR · Russian only** for a single Russian decoder in chat. This also skips the German microphone download. It can mishear very short phrases, mixed languages and names. Type the message if needed. **Record only** lets you compare your voice in exercises without transcription.
- **Read aloud** defaults to local synthesis. Expand **Local voices** to choose a voice per language for the current teacher. Switch teachers to change the other set. Scripted lines use their own language. For generated replies defuss-lid chooses among Russian, German and English for each sentence. If a voice cannot load, scripted lines can still play their built-in recording. On-device chat keeps both speech engines local even when API speech is selected for other modes.
- Use HTTPS or localhost with WebAssembly SIMD and microphone permission. Models download directly from Hugging Face when needed. The browser caches them where supported. First use needs network access and enough storage. Clearing site data removes caches and local progress. The chat model's **Remove download** button only clears the chat model and its runtime.

| First use | Approximate transfer | Anya | Maxim |
| --- | ---: | --- | --- |
| TinyASR for Russian practice, including Silero | 36 MB | | |
| TinyASR for multilingual chat, including Silero and language detection | 68 MB | | |
| Tiny Vanya INT8, Russian | 58 MB | F1 | M1 |
| Kitten TTS 2 Nano INT4, German | 11 MB | Anna | Lukas |
| Kitten TTS 2 Nano INT4, English | 23 MB | Eleanor | Otis |

The microphone modes share the English/Russian pack. A second Russian speaker adds about 44 MB. Voice packs share some resources. See [model and runtime notices](ASSETS.md) before redistribution.

### On device

Choose **Free chat**, **On device**, then **Load model**. This mode is the default when no chat provider is configured. It works in the static build and the Bun app. Use HTTPS or localhost and a browser with WebGPU and graphics acceleration. The browser downloads LFM2.5-230M Q4_0 (149 MB) and its WebGPU runtime from Hugging Face on demand. **Unload model** releases GPU memory. **Remove download** clears its saved files. Browsers can evict cached data.

Type in your language. A short C7d instruction asks for one or two very simple Russian sentences at A1 to A2 level. Select **Translate** under a reply to add the English or German meaning. Change the language in the top bar to request the other translation. Select **Hide translation** to practise reading without it.

Russian is experimental on this small model. It can misunderstand the input, make grammar mistakes or mistranslate a reply. If it produces no usable Russian, Volna labels a prepared response **Practice phrase**. Local chat supports voice and text. It keeps its own history in memory, translates on this device and limits **Words** to matching cards. Switching to API chat keeps the two conversations separate.

### API chat

For a static build, use **Settings**. For Bun, copy `.env.example` to `.env`, set `OPENAI_API_KEY` for the three defaults and restart Bun. Choose **API chat** to use the configured chat provider. You can keep both speech engines local. In that case the provider receives chat text, including partial hypotheses, and the microphone audio stays in the browser. Settings shows the configured drivers. It cannot verify credentials or model access.

In a new chat, select **Practice** with the current lesson title for guided role-play. The teacher is prompted to open as the first speaker. You take the second role and can improvise in Russian by text or voice. The header shows your role. **New chat** clears the scene. The scripted lessons use fixed text, while the connected model generates the role-play replies.

For free conversation, type a message or start voice chat. After mic startup, speak Russian normally. You can speak over the tutor to interrupt a reply. Headphones help prevent speaker echo from triggering voice detection. In Settings, choose how long a pause ends a turn. Fast waits 320 ms, Balanced waits 512 ms and Extra time waits 800 ms. The change applies on the next microphone start. Use End voice chat to release the microphone. New chat also clears the in-memory conversation.

After a turn, tap **Words** to preview the Russian vocabulary from both speakers. Confirm to study it. The app reuses known cards. For unfamiliar words only, it asks the configured chat model for short English and German meanings and a picture cue. This extra request can incur fees. Check the preview for names or other private words before confirming. Definitions are model suggestions, with a generic speech picture when no symbol matches. New words need live TTS for audio. Their cards persist under **New chat words**. The **This chat** selection lasts until you reset the chat or reload.

[Provider setup](PROVIDERS.md) includes independent local and remote endpoints, examples, cancellation semantics and the two streaming WebSocket contracts. Speculative requests may incur fees even when cancelled. Service providers receive speech or text according to which features you use.

## Development

- `bun run build` emits the entire server and its public directory in `dist/`. Move that directory as a unit to a matching platform. Run `bun server.js` inside it.
- `make setup` installs the locked dependencies and the matching defuss-shadcn component skill. This archive already contains the skill in `.agents/skills/defuss-shadcn/`.
- `make verify` runs TypeScript, oxlint, the Bun test suite, coverage and Chromium against a fresh copy of the build. Set `CHROMIUM_PATH` to a Chromium executable or install the Playwright browser with `bunx playwright-core install chromium`. Browser tests use a file-backed microphone, disposable data and loopback speech services. No API key is required.
- `make gate` runs the pinned defuss-vae verifier with the same checks, including source and documentation checks. Use a Git working tree for change tracking. The verifier requires Python 3.9 or later. The application itself runs in Bun.
- `bun scripts/vad-check.ts` checks Silero segmentation on the default synthetic clips using ffmpeg, the microphone resampler and the default quiet interval. It lists missed and split clips per language. Pass `--words` to test only the 980 Russian word forms. This measures voice detection only.
- `bun scripts/illustrate.ts` rebuilds the SVGs in `public/pictures` and `public/scenes` from the pinned local vector package. Artwork is bundled. The app never contacts an image service. Add new form translations and image cues in `src/learning/lexicon/`. The curriculum test rejects uncovered forms, missing images and duplicate cards.
- `src/learning/content.ts` groups the lessons. Edit the adjacent topic files to change the material. Preserve existing lesson IDs and row order when adding lessons to keep old review keys valid. For optional recording regeneration, install the Piper 1.9.3 CLI and ffmpeg locally and run `bun scripts/cache.ts /path/to/models`. The model directory must contain the three ONNX models named in the script and each adjacent `.onnx.json` file. The recording cache ships ready to use. The renderer accepts `--missing`, `--lang ru,de`, `--id cafe-l0,cafe-w0` and `--dry-run`. Check the contextual stress overrides in `scripts/stress.ts` when changing homographs.

- `bun scripts/static-test.ts` checks the static build under a project subpath with loopback HTTP providers. Build it first with `bun run build:static` and set `CHROMIUM_PATH` to your Chromium executable.

## Local data and limits

When using Bun, keep `.env` and `var/volna/` private. The server binds to loopback and accepts same-origin browser writes. Its single learner profile is shared by all browsers on this machine. Do not expose it directly on a network. Stop the server before copying the database for backup. `VOLNA_DATA` selects a different path. `PORT` changes the listening port.

WebGL2 enables live expressions and speech animation. Without it, a still render remains visible. AudioWorklet and microphone access require a supported secure browser context, including loopback. Timing, transcription quality, and physical echo cancellation depend on your device, network, language and providers.

See [Architecture](ARCH.md) and [asset provenance](ASSETS.md).
