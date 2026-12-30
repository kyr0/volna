import { readViaAPI } from "./voice/api-readout"
import { Recognizer } from "./local/asr"
import { identify, type Language } from "./local/language"
import { synthesize, Sentences } from "./local/speech"
import type { Teacher } from "./learning/dialogue"
import type { Mood } from "./learning/content"
import {
  answer,
  speculate,
  cancelTranslation,
  checkCache,
  loadModel,
  removeModel,
  translateTurn,
  unloadModel,
} from "./local/chat"
import { Dialogue, clip, version } from "./learning/dialogue"
import "defuss-shadcn/dist/components/core.js"
import "defuss-shadcn/dist/components/dialog/dialog.js"
import "defuss-shadcn/dist/components/session/session.js"
import "defuss-shadcn/dist/components/questionnaire/questionnaire.js"
import { initialMode, cursorAfterGrade, typedMatches } from "./learning/practice"
import { df$ } from "defuss-query"
import {
  s,
  t,
  stage,
  render,
  panel,
  transcript,
  dialog,
  dialogs,
  notify,
  previewChat,
  player,
  pages,
  filterLessons,
  filterCards,
  lesson,
  current,
  trainer,
  exerciseNow,
  recallHidden,
  due,
  type Page,
} from "./ui"
import { tokens, speechMatches } from "./learning/token"
import { exampleFor, lessons, words, phrases, type Phrase, type Native } from "./learning/content"
import type { Review, Rating } from "../vendor/defuss-backplane/src/russian/schedule"
import { data, voice, browser } from "./runtime"
import { type Update } from "./voice/link"
import type { TutorAvatar } from "./avatar"

let avatar: TutorAvatar | undefined
let id = 0,
  job = new AbortController(),
  mic: AbortController | undefined
let frames: Int16Array[] = [],
  activeCapture = 0,
  target: Phrase | undefined
let pendingSpeech = false
let spoken: Sentences | undefined
let queued = Promise.resolve()
const deviceVoice = () => s.local || s.audio !== "auto"

function speechStatus(status: string) {
  s.speechStatus = status
  const el = document.getElementById("speech-status")
  if (el) el.textContent = status
}

async function speakLocal(
  text: string,
  teacher: Teacher,
  mood: Mood,
  signal: AbortSignal,
  language?: Language,
) {
  signal.throwIfAborted()
  speechStatus(t("Preparing speech…", "Stimme wird vorbereitet…"))
  try {
    const audio = await synthesize(
      text,
      teacher,
      signal,
      (event) => {
        if (signal.aborted) return
        if (event.stage === "loading" && event.total)
          speechStatus(
            t("Loading voice · ", "Stimme laden · ") + Math.round((100 * event.loaded) / event.total) + "%",
          )
        else speechStatus(t("Preparing speech…", "Stimme wird vorbereitet…"))
      },
      language,
    )
    signal.throwIfAborted()
    player.mood(mood)
    player.synthesized(audio.samples, audio.sampleRate)
    s.playing = true
    stage()
  } finally {
    if (!signal.aborted) speechStatus("")
  }
}

function reader(teacher: Teacher, language?: Language) {
  const signal = job.signal
  const local = deviceVoice()
  let failed = false
  return new Sentences((text, mood) => {
    if (!signal.aborted && !s.playing) {
      s.playing = true
      stage()
    }
    queued = queued
      .then(async () => {
        if (signal.aborted || failed) return
        if (local) await speakLocal(text, teacher, mood, signal, language)
        else {
          const lang = language ?? (await identify(text))
          if (!lang) throw new Error("Unidentified speech")
          signal.throwIfAborted()
          player.mood(mood)
          await readViaAPI(text, lang, teacher, mood, signal, (samples) => {
            if (!s.playing) {
              s.playing = true
              stage()
            }
            player.pcm(samples)
          })
        }
      })
      .catch(() => {
        failed = true
        if (!signal.aborted)
          notify(
            t(
              "Speech unavailable. Check your connection or voice settings.",
              "Stimme nicht verfügbar. Prüfe Verbindung und Spracheinstellungen.",
            ),
          )
      })
  })
}
async function drain(text: string) {
  const turn = id
  spoken?.update(text, true)
  spoken = undefined
  await queued
  if (turn === id) finish()
}

const link = voice(
  receive,
  (incoming, pcm) => {
    if (incoming !== id) return
    if (!s.playing) {
      s.playing = true
      stage()
    }
    player.pcm(pcm)
  },
  () => {
    if (pendingSpeech || (mic && s.input === "api" && !(s.local && s.page === "chat"))) {
      stopMic()
      stop()
      render()
      notify(t("Voice connection lost. Try again.", "Verbindung unterbrochen."))
    }
  },
)
function stop() {
  if (s.local && s.page === "chat") {
    cancelTranslation()
    const turn = s.messages.at(-1)
    if (s.busy && turn && !turn.complete) turn.failed = true
  }
  target = undefined
  s.checking = false
  job.abort()
  spoken = undefined
  queued = Promise.resolve()
  speechStatus("")
  player.stop()
  if (pendingSpeech) link.send({ type: "cancel", id })
  pendingSpeech = false
  id++
  job = new AbortController()
  s.playing = s.paused = s.busy = false
}
function stopMic() {
  mic?.abort()
  mic = undefined
  s.live = ""
  s.recording = false
  activeCapture = 0
}
function clearPractice() {
  stopMic()
  stop()
  frames = []
  s.take = false
  s.heard = ""
}
function newAttempt() {
  s.attempt++
  s.revealed = false
  s.answer = ""
  s.checked = undefined
  s.skipped = false
}

/** Final ASR goes through the same validated forward step as typed recall. */
function finishSpeaking(p: Phrase, transcript = "") {
  const form = trainer()
  if (!form || s.page !== "vocab" || s.current !== p || s.all || exerciseNow() !== "speak") return
  s.checking = false
  const field = form.querySelector<HTMLInputElement>("input[data-answer]")!
  field.value = transcript
  const next = form.querySelector<HTMLButtonElement>('[data-questionnaire="next"]')!
  next.disabled = false
  form.requestSubmit(next)
}

document.addEventListener("questionnaire-invalid", (event) => {
  if (event.target !== trainer()) return
  const error = document.querySelector<HTMLElement>("#trainer .questionnaire-error")
  if (error)
    error.textContent =
      exerciseNow() === "choice"
        ? t("Choose an answer first.", "Wähle zuerst eine Antwort.")
        : t("Enter an answer first.", "Gib zuerst eine Antwort ein.")
})

document.addEventListener("questionnaire-step", (event) => {
  const form = trainer(),
    p = s.current
  if (!form || event.target !== form || s.page !== "vocab" || !p || s.all || s.revealed) return
  const detail = (event as CustomEvent<{ step: string; answers: { answer?: string } }>).detail
  if (detail.step !== "rating") return
  const method = exerciseNow()
  const answer = detail.answers.answer?.trim() ?? ""
  s.answer = answer
  s.skipped = !answer && (method === "choice" || method === "type")
  const context = exampleFor(p, s.scope, lesson())?.line.ru
  if (answer) {
    if (method === "type") s.checked = typedMatches(answer, p.ru, context)
    if (method === "choice") s.checked = answer === p.ru
  }
  s.revealed = true
  panel()
  if (method !== "read") void say(p)
  else stage()
  form.querySelector<HTMLElement>("#feedback")?.focus({ preventScroll: true })
})

// Enter on the page must never assign a grade or close a recording.
document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Enter" || !trainer()) return
    if (
      (event.target === document.body || event.target === document.documentElement) &&
      (s.revealed || s.live || s.checking || s.grading)
    )
      event.preventDefault()
  },
  true,
)

let selectedRating: Rating | undefined
document.addEventListener(
  "submit",
  (event) => {
    const form = trainer()
    if (!form || form !== event.target) return
    selectedRating = undefined
    if (s.revealed) selectedRating = event.submitter?.dataset.rating as Rating | undefined
    if (s.live || s.grading || s.checking || (s.revealed && !selectedRating)) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  },
  true,
)
document.addEventListener("questionnaire-submit", (event) => {
  const form = trainer()
  if (!form || event.target !== form || !s.current || s.page !== "vocab" || s.all || !s.revealed) return
  const rating = selectedRating
  selectedRating = undefined
  if (!rating || s.grading || s.live || s.checking) return form.api?.setState("review")
  void reviewAction("grade", s.current, rating)
})
function finish() {
  const turn = id
  player.finish(() => {
    if (turn !== id) return
    pendingSpeech = s.playing = s.busy = s.paused = false
    if (s.page === "lessons" || s.page === "chat") panel()
    stage()
  })
}
function receive(ev: Update) {
  if (ev.id !== id) return
  const exchange = s.messages.at(-1)
  switch (ev.type) {
    case "warning":
      notify(ev.text)
      break
    case "error":
      stopMic()
      stop()
      s.heard = ""
      render()
      notify(ev.text)
      break
    case "partial":
    case "final":
      if (target) {
        const final = ev.type === "final"
        const example = s.page === "vocab" ? exampleFor(target, s.scope, lesson()) : undefined
        const matching = final && speechMatches(ev.text, target.ru, example?.line.ru)
        s.heard = ev.text
          ? (!final ? "… " : matching ? "✓ " : t("Heard · ", "Erkannt · ")) + ev.text
          : t("No words recognized.", "Keine Wörter erkannt.")
        if (final && s.page === "lessons") {
          pendingSpeech = false
          target = undefined
          s.checking = false
          submitReply(ev.text, frames)
        } else if (final && s.page === "vocab") {
          pendingSpeech = false
          finishSpeaking(target, ev.text)
        } else panel()
      } else if (exchange) {
        exchange.user = ev.text
        if (ev.type === "final" && !exchange.language) void classifyInput(exchange, ev.text, job.signal)
        transcript()
      }
      break
    case "delta":
      if (exchange) {
        exchange.reply += ev.text
        spoken?.update(exchange.reply)
        transcript()
        df$("#russian").text(exchange.reply)
      }
      break
    case "mood":
      if (spoken) spoken.tone(ev.mood)
      else if (!s.providers?.ttsReady || !s.autoSpeak) avatar?.setEmotion(ev.mood)
      else player.mood(ev.mood)
      break
    case "done":
      if (spoken && exchange) void drain(exchange.reply)
      else finish()
      break
  }
}
async function say(p: Phrase, lang: Native | "ru" = "ru") {
  stopMic()
  stop()
  const turn = id
  s.playing = true
  stage()
  try {
    await player.ready()
    if (turn !== id) return
    if (s.audio === "device" || (p.image && s.audio === "local")) {
      try {
        await speakLocal(p[lang], s.teacher, p.mood, job.signal, lang)
      } catch (error) {
        if (turn !== id || p.image) throw error
        notify(
          t("Voice unavailable. Playing the recording.", "Stimme nicht verfügbar. Aufnahme wird abgespielt."),
        )
        player.mood(p.mood)
        await player.cached("voice/" + clip(p, lang, s.teacher), job.signal)
      }
      if (turn === id) finish()
    } else if (s.providers?.ttsReady && s.audio === "auto") {
      await link.ready()
      if (turn !== id) return
      pendingSpeech = true
      link.send({ type: "speak", id, lang, mood: p.mood, text: p[lang], teacher: s.teacher })
    } else {
      player.mood(p.mood)
      await player.cached("voice/" + clip(p, lang, s.teacher), job.signal)
      if (turn === id) finish()
    }
  } catch {
    if (id === turn) {
      stop()
      stage()
      notify(t("Could not play audio.", "Wiedergabe fehlgeschlagen."))
    }
  }
}
function latest() {
  requestAnimationFrame(() => {
    const view = document.getElementById("rows")
    if (view) view.scrollTop = view.scrollHeight
  })
}
function submitReply(text: string, audio?: Int16Array[]) {
  if (s.live || s.checking || s.dialogue.finished || (!text.trim() && !audio?.length)) return
  const matched = s.dialogue.answer(text, audio)
  clearPractice()
  afterReply(matched)
}
function afterReply(advance: boolean) {
  if (advance && !s.dialogue.finished) void selectLine(s.dialogue.turn)
  else {
    s.line = s.dialogue.lastVisible
    render()
  }
  latest()
}
function selectLine(index: number) {
  if (!lesson().lines[index] || index > s.dialogue.lastVisible || s.checking || s.live) return
  s.take = false
  frames = []
  s.heard = ""
  s.line = index
  const result = say(current())
  panel()
  return result
}
async function replay(audio: Int16Array[]) {
  if (s.live || s.checking || !audio.length) return
  stop()
  const turn = id
  await player.ready()
  if (turn !== id) return
  const samples = new Int16Array(audio.reduce((sum, v) => sum + v.length, 0))
  let pos = 0
  for (const block of audio) {
    samples.set(block, pos)
    pos += block.length
  }
  player.pcm(samples, true)
  s.playing = true
  stage()
  finish()
}
async function classifyInput(turn: import("./local/tutor").Turn, text: string, signal: AbortSignal) {
  const lang = await identify(text).catch(() => undefined)
  if (lang && !signal.aborted && turn.user === text) {
    turn.language = lang
    transcript(false)
  }
}
function chatTurn(text = "") {
  stop()
  s.busy = true
  s.messages.push({ user: text, reply: "", teacher: s.teacher })
  const turn = s.messages.at(-1)!
  if (text) void classifyInput(turn, text, job.signal)
  if (s.messages.length > 40) {
    const previous = s.messages.shift()!
    for (const form of tokens(previous.user + " " + previous.reply)) s.previousForms.add(form)
  }
  pendingSpeech = !s.local
  if ((deviceVoice() || s.providers?.ttsReady) && s.autoSpeak && !player.muted) spoken = reader(s.teacher)
}
async function respondLocally() {
  const turn = s.messages.at(-1)!
  const signal = job.signal
  await answer(turn, signal, (text) => spoken?.update(text))
  if (!signal.aborted && !turn.complete) {
    stop()
    return
  }
  if (signal.aborted) return
  if (!spoken && turn.complete)
    avatar?.setEmotion(turn.reply.includes("?") ? "curious" : turn.reply.includes("!") ? "happy" : "neutral")
  if (spoken && turn.complete) await drain(turn.reply)
}
async function sendChat(text: string) {
  if (!text.trim()) return
  if (s.local) {
    if (s.busy || s.model !== "ready") return
    chatTurn(text)
    render()
    const signal = job.signal
    if (spoken) {
      try {
        await player.ready()
      } catch {
        if (signal.aborted) return
        spoken = undefined
        notify(t("Audio unavailable. Continuing in text.", "Kein Ton. Weiter im Textchat."))
      }
    }
    if (!signal.aborted) await respondLocally()
    return
  }
  if (!s.providers?.chatReady) return dialog("settings")
  if (activeCapture) stopMic()
  chatTurn(text)
  const turn = id
  stage()
  panel()
  try {
    await Promise.all([player.ready(), link.ready()])
    if (turn === id)
      link.send({
        type: "chat",
        browserTTS: true,
        teacher: s.teacher,
        text,
        lang: s.lang,
        id,
        scene: s.scenario?.id,
      })
  } catch {
    if (turn === id) {
      stop()
      render()
      notify(t("Could not start chat.", "Chat nicht verfügbar."))
    }
  }
}
async function toggleMic() {
  if (mic) {
    stopMic()
    stop()
    render()
    return
  }
  const expected = s.page === "lessons" ? s.dialogue.expected : s.page === "vocab" ? s.current : undefined
  if (s.page !== "chat" && (!expected || s.checking)) return
  const practice = !!expected
  const localChat = !practice && s.local
  if (localChat && s.model !== "ready") return
  // Local chat must never inherit either API connection from a different mode.
  const device = localChat || s.input === "device" || s.input === "ru" || (!practice && s.input === "record")
  const remote = !device && s.input === "api"
  if ((remote && !s.providers?.asrReady) || (!practice && !localChat && !s.providers?.chatReady))
    return dialog("settings")
  if (s.page === "lessons") s.line = s.dialogue.turn + 1
  if (s.page === "vocab" && s.revealed) newAttempt()
  stop()
  const owner = (mic = new AbortController())
  const signal = owner.signal
  const capture = new AbortController()
  signal.addEventListener("abort", () => capture.abort(), { once: true })
  s.live = t("Starting mic…", "Mikro startet…")
  s.take = false
  s.heard = ""
  frames = []
  render()
  function fail(error?: unknown) {
    if (signal.aborted) return
    stopMic()
    stop()
    render()
    notify(
      error instanceof DOMException && error.name === "NoMatchError"
        ? t("No words recognized. Please try again.", "Keine Wörter erkannt. Versuche es erneut.")
        : t(
            "Could not start voice input. Check microphone access and model downloads.",
            "Spracheingabe fehlgeschlagen. Prüfe Mikrofonzugriff und Modelldownloads.",
          ),
    )
  }
  // Serialize decoder start, preroll, live frames and flush. A new VAD onset
  // interrupts playback synchronously, even while the old decoder drains.
  let work = Promise.resolve()
  let decoding = 0
  let count = 0
  function enqueue(task: () => void | Promise<void>) {
    work = work.then(() => (signal.aborted ? undefined : task())).catch(fail)
  }
  function recognized(text: string, language: Language, final: boolean) {
    if (signal.aborted || decoding !== id) return
    if (practice) {
      if (final) stopMic()
      receive({ type: final ? "final" : "partial", text, id, mood: "neutral" })
      return
    }
    const turn = s.messages.at(-1)!
    turn.language = language
    turn.user = text
    transcript()
    if (localChat) {
      if (final) void respondLocally()
      else speculate(turn, job.signal)
    } else link.send({ type: "transcript", id, text, language, final })
  }
  const recognizer = device
    ? new Recognizer({
        update: (text, language) => recognized(text, language, false),
        progress: (fraction) => {
          if (!signal.aborted) speechStatus("TinyASR · " + Math.round(fraction * 100) + "%")
        },
        error: fail,
      })
    : undefined
  signal.addEventListener("abort", () => recognizer?.dispose(), { once: true })
  try {
    if (device) speechStatus(t("Preparing TinyASR…", "TinyASR wird geladen…"))
    const [{ startMic }] = await Promise.all([
      import("./voice/mic"),
      player.ready(),
      remote || (!localChat && !practice) ? link.ready() : undefined,
      recognizer?.prepare(practice || s.input === "ru" ? "ru" : undefined),
    ])
    if (signal.aborted) return
    speechStatus("Silero VAD…")
    await startMic(
      {
        onStart() {
          if (signal.aborted) return
          if (practice) {
            stop()
            target = expected
            pendingSpeech = remote
          } else chatTurn()
          activeCapture = id
          const current = id
          count = 0
          s.recording = true
          s.live = t("Listening…", "Ich höre zu…")
          if (remote || (!practice && !localChat))
            link.send({
              id,
              type: "start",
              teacher: s.teacher,
              practice,
              lang: s.lang,
              scene: practice ? undefined : s.scenario?.id,
              browserASR: device,
              browserTTS: true,
              multilingual: !practice,
            })
          if (recognizer)
            enqueue(() => {
              decoding = current
              return recognizer.start()
            })
          stage()
          panel()
        },
        onFrame(pcm, mono) {
          if (signal.aborted || activeCapture !== id) return
          if (++count > 2800) return fail()
          if (practice) frames.push(pcm)
          if (remote) link.send(pcm)
          if (recognizer) enqueue(() => recognizer.push(Float32Array.from(mono, (v) => v / 32768)))
        },
        onEnd() {
          if (signal.aborted || activeCapture !== id) return
          activeCapture = 0
          s.recording = false
          if (practice) {
            capture.abort()
            s.take = true
            s.live = ""
            s.checking = remote || device
            s.heard = s.checking
              ? t("Checking…", "Prüfe…")
              : t("Recorded locally. Listen and compare.", "Lokal aufgenommen. Anhören und vergleichen.")
            if (!device) stopMic()
            if (!s.checking && expected && s.page === "vocab") return finishSpeaking(expected)
            if (!s.checking && s.page === "lessons") return submitReply("", frames)
          } else s.live = t("Mic on", "Mikro an")
          if (remote) link.send({ type: "end", id })
          if (recognizer)
            enqueue(async () => {
              try {
                const { text, language } = await recognizer.finish()
                if (!practice && !text.trim()) throw new DOMException("Empty transcript", "NoMatchError")
                recognized(text, language, true)
              } catch (error) {
                if (!practice && error instanceof DOMException && error.name === "NoMatchError") {
                  if (decoding === id && !signal.aborted) {
                    stop()
                    render()
                    notify(t("I didn’t catch that. Try again.", "Bitte noch einmal sprechen."))
                  }
                  return
                }
                throw error
              }
            })
          panel()
          stage()
        },
        onLevel(level) {
          const el = document.querySelector<HTMLProgressElement>("#level")
          if (el) el.value = level
        },
        onError: fail,
      },
      capture.signal,
      s.silence,
    )
    if (signal.aborted || capture.signal.aborted) return
    speechStatus("")
    if (!s.recording)
      s.live = practice ? t("Say your reply", "Sprich deine Antwort") : t("Mic on", "Mikro an")
    panel()
    stage()
  } catch (error) {
    fail(error)
  }
}
async function sync() {
  if (browser) s.providers = browser.providers.status
  const res = await data("/api/state")
  if (!res.ok) throw new Error()
  const state = (await res.json()) as { providers: typeof s.providers; reviews: Review[]; custom: Phrase[] }
  s.reviews = new Map(state.reviews.map((r) => [r.id, r]))
  s.providers = state.providers
  s.custom = state.custom ?? []
}
async function reviewAction(action: "save" | "grade", p: Phrase, rating?: Rating) {
  if (s.grading) return
  s.grading = true
  const page = s.page
  const mode = s.mode
  const attempt = s.attempt
  if (action === "grade") {
    clearPractice()
    panel()
  }
  try {
    const res = await data("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id: p.id, rating, reps: s.reviews.get(p.id)?.reps ?? 0 }),
    })
    if (res.status === 409)
      notify(t("Card changed in another tab.", "Karte wurde in einem anderen Tab geändert."))
    else if (!res.ok) throw new Error()
    await sync()
    if (action === "save") notify(t("Saved to vocabulary", "Als Vokabel gespeichert"))
    if (res.ok && action === "grade" && mode === "mixed") {
      s.cursor = cursorAfterGrade(mode, s.cursor)
      localStorage.setItem("mixedCursor", String(s.cursor))
    }
    if (page === s.page && action === "grade" && (attempt === s.attempt || s.current?.id === p.id)) {
      newAttempt()
      s.current = due()[0]
    }
  } catch {
    notify(t("Could not save your review.", "Speichern fehlgeschlagen."))
  } finally {
    s.grading = false
    stage()
    panel()
  }
}
function change(page: Page) {
  df$("#notice").prop("hidden", true)
  clearPractice()
  s.expanded = false
  s.page = page
  if (page === "vocab") {
    s.cardQuery = ""
    s.current = due()[0]
    newAttempt()
    s.all = false
  }
  if (page === "chat" && s.local) void checkCache()
  render()
}
function choose(index: number) {
  if (!lessons[index]) return
  s.dialogue = new Dialogue(lessons[index])
  s.lesson = index
  s.line = 0
  localStorage.setItem("lesson", lesson().id)
  change("lessons")
  queueMicrotask(dialogs)
}
function chatForms() {
  const forms = new Set(s.previousForms)
  for (const m of s.messages) {
    for (const word of tokens(m.user + " " + m.reply)) forms.add(word)
  }
  if (s.local) {
    // Collect only existing cards. Never send new local words to the API dictionary.
    const known = new Set([...words, ...s.custom].map((p) => p.ru.toLowerCase()))
    return [...forms].filter((form) => known.has(form))
  }
  return [...forms]
}
async function collectWords() {
  const forms = chatForms()
  if (!forms.length || s.collecting) return
  const owner = job.signal
  s.collecting = true
  panel()
  try {
    const known = new Map([...words, ...s.custom].map((p) => [p.ru.toLowerCase(), p]))
    const missing = forms.filter((ru) => !known.has(ru))
    for (let offset = 0; offset < missing.length; offset += 16) {
      const res = await data("/api/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ words: missing.slice(offset, offset + 16) }),
        signal: owner,
      })
      if (!res.ok) throw Error()
      const { cards } = (await res.json()) as { cards: Phrase[] }
      for (const p of cards) known.set(p.ru.toLowerCase(), p)
    }
    await sync()
    owner.throwIfAborted()
    s.chatDeck = forms.map((form) => known.get(form)!)
    s.scope = "chat"
    change("vocab")
  } catch {
    if (!owner.aborted) {
      await sync().catch(() => {})
      notify(
        t(
          "Could not translate all words. Check your model and retry. Saved cards are kept.",
          "Nicht alle Wörter übersetzt. Modell prüfen und erneut versuchen. Gespeicherte Karten bleiben erhalten.",
        ),
      )
    }
  } finally {
    s.collecting = false
    if (s.page === "chat") panel()
  }
}
async function action(button: HTMLButtonElement) {
  const a = button.dataset.action!
  if (pages.includes(a as Page)) return change(a as Page)
  if (a === "keys" || a.startsWith("key-")) {
    const input = document.querySelector<HTMLInputElement>("#typed-answer")
    if (!input || s.revealed) return
    if (a === "keys") {
      s.keys = !s.keys
      localStorage.setItem("cyrillicKeys", s.keys ? "yes" : "no")
      input.inputMode = s.keys ? "none" : "text"
      button.setAttribute("aria-expanded", String(s.keys))
      df$("#cyrillic").prop("hidden", !s.keys)
    } else {
      const k = a.slice(4)
      let start = input.selectionStart ?? input.value.length
      const end = input.selectionEnd ?? start
      if (k === "erase" && start === end) start = Math.max(0, start - 1)
      const value = k === "erase" ? "" : k === "space" ? " " : k
      if (input.value.length - (end - start) + value.length <= input.maxLength) {
        input.setRangeText(value, start, end, "end")
        input.dispatchEvent(new Event("input", { bubbles: true }))
      }
    }
    input.focus({ preventScroll: true })
    if (a === "keys" && s.keys) document.getElementById("cyrillic")?.scrollIntoView({ block: "nearest" })
    return
  }
  if (a.startsWith("take-")) return replay(s.dialogue.replies[Number(a.slice(5))]?.audio ?? [])
  if (a.startsWith("option-")) {
    const p = phrases.find((x) => x.id === a.slice(7)) ?? s.custom.find((x) => x.id === a.slice(7))
    if (p) return say(p)
    return
  }
  if (a.startsWith("line-")) return selectLine(Number(a.slice(5)))
  if (a.startsWith("choose-")) return choose(Number(a.slice(7)))
  if (a.startsWith("save-")) {
    const p = version(lesson().lines[Number(a.slice(5))], s.teacher)
    if (s.reviews.has(p.id)) {
      notify(t("Already in vocabulary", "Bereits gespeichert"))
      return
    }
    return reviewAction("save", p)
  }
  const playback = /^listen-(reply|gloss)-(\d+)$/.exec(a)
  if (playback && s.page === "chat") {
    const turn = s.messages[Number(playback[2])]
    const gloss = playback[1] === "gloss"
    const text = gloss ? turn?.translations?.[s.lang] : turn?.reply
    if (!text || s.recording || s.busy) return
    stop()
    const signal = job.signal
    s.playing = true
    stage()
    try {
      await player.ready()
      if (signal.aborted) return
      spoken = reader(turn.teacher, gloss ? s.lang : undefined)
      await drain(text)
    } catch {
      if (!signal.aborted) {
        stop()
        render()
        notify(t("Could not read this reply.", "Vorlesen fehlgeschlagen."))
      }
    }
    return
  }
  if (a.startsWith("listen-")) {
    const p = phrases.find((p) => p.id === a.slice(7)) ?? s.custom.find((p) => p.id === a.slice(7))
    if (p) {
      if (s.all) s.current = p
      return say(p)
    }
    return
  }
  if (a.startsWith("gloss-")) return translateTurn(Number(a.slice(6)))
  if (a.startsWith("topic-")) return sendChat(button.textContent!)
  switch (a) {
    case "load-model":
      return loadModel(stop)
    case "unload-model":
    case "cancel-load":
      stopMic()
      stop()
      unloadModel()
      return
    case "clear-model":
      return removeModel()
    case "hear-reference":
      if (s.current) await say(s.current)
      break
    case "toggle-hint":
      s.choiceHint = !s.choiceHint
      localStorage.setItem("choiceHint", s.choiceHint ? "show" : "hide")
      stage()
      panel()
      break
    case "restart-lesson":
      choose(s.lesson)
      break
    case "accept-reply":
      if (!s.live && !s.checking && s.dialogue.accept()) {
        clearPractice()
        afterReply(true)
      }
      break
    case "en":
    case "de":
      cancelTranslation()
      s.lang = a
      localStorage.setItem("native", a)
      render()
      queueMicrotask(dialogs)
      break
    case "collect": {
      if (s.busy || s.recording) return notify(t("Finish this turn first.", "Bitte erst den Satz beenden."))
      clearPractice()
      render()
      const forms = chatForms()
      if (!forms.length)
        return notify(
          s.local
            ? t("No matching cards in your deck yet.", "Noch keine passenden Karten im Wortschatz.")
            : t("No Russian words yet.", "Noch keine russischen Wörter."),
        )
      previewChat(forms)
      break
    }
    case "collect-now":
      ;(document.getElementById("collect") as HTMLDialogElement).close()
      await collectWords()
      break
    case "roleplay":
      s.scenario = lesson()
      await sendChat(`Давай разыграем диалог «${lesson().ru}». Начинай!`)
      break
    case "study-words":
      s.wordsOnly = true
      localStorage.setItem("wordsOnly", "yes")
      s.scope = "lesson"
      change("vocab")
      break
    case "study":
      s.scope = "lesson"
      change("vocab")
      break
    case "setup":
      dialog("settings")
      break
    case "scene":
    case "choose":
    case "settings":
    case "language":
      dialog(a)
      break
    case "reset":
      stopMic()
      stop()
      s.scenario = undefined
      s.previousForms.clear()
      s.chatDeck = []
      if (s.scope === "chat") s.scope = ""
      s.messages = []
      if (!s.local) link.send({ type: "reset" })
      render()
      break
    case "prevLesson":
      choose(s.lesson - 1)
      break
    case "nextLesson":
      choose(s.lesson + 1)
      break
    case "next":
      await selectLine(s.line + 1)
      break
    case "prev":
      await selectLine(s.line - 1)
      break
    case "mic":
      await toggleMic()
      break
    case "stop":
      if (s.recording) stopMic()
      stop()
      render()
      break
    case "play":
      if (s.playing) {
        if (s.paused) await player.ready()
        else await player.pause()
        s.paused = !s.paused
        stage()
      } else if (s.page === "lessons") await selectLine(s.line)
      else if (s.current) await say(s.current, recallHidden() ? s.lang : "ru")
      break
    case "take":
      return replay(frames)
    case "speed":
      player.rate = player.rate === 1 ? 0.85 : player.rate === 0.85 ? 0.7 : player.rate === 0.7 ? 1.15 : 1
      stage()
      if (s.playing && s.page === "lessons") await say(current(), "ru")
      break
    case "mute":
      player.muted = !player.muted
      stage()
      break
    case "context-native":
    case "context": {
      const example = s.current && exampleFor(s.current, s.scope, lesson())
      if (example) await say(example.line, a === "context-native" ? s.lang : "ru")
      break
    }
    case "translate": {
      const p = s.page === "vocab" ? s.current : current()
      if (p) await say(p, s.lang)
      panel()
      break
    }
    case "expand":
      s.expanded = !s.expanded
      render()
      break
    case "browse":
      clearPractice()
      s.cardQuery = ""
      s.all = !s.all
      newAttempt()
      s.current = s.all ? undefined : due()[0]
      render()
      break
  }
}
df$(document).on("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("button[data-action]")
  if (button && button.type !== "submit")
    void action(button).catch(() => notify(t("Could not complete the action.", "Aktion fehlgeschlagen.")))
})
df$(document).on("input", (event) => {
  const field = event.target as HTMLInputElement
  if (field.id === "lesson-text") s.dialogue.draft = field.value
  if (field.id === "lesson-search") filterLessons()
  if (field.id === "word-search") {
    s.cardQuery = field.value
    filterCards()
  }
})
// Separate both transcripts and role-play state. Switching to API must never
// upload any part of the on-device conversation or dictionary.
let otherChat: Pick<typeof s, "messages" | "previousForms" | "scenario" | "chatDeck"> = {
  messages: [],
  previousForms: new Set(),
  scenario: undefined,
  chatDeck: [],
}
function switchEngine(local: boolean) {
  if (local === s.local) return
  clearPractice()
  if (s.model === "loading") unloadModel()
  const { messages, previousForms, scenario, chatDeck } = s
  Object.assign(s, otherChat, { local })
  otherChat = { messages, previousForms, scenario, chatDeck }
  if (s.scope === "chat") s.scope = ""
  localStorage.setItem("volna:chat", local ? "local" : "api")
  // The composer may hold a private unsent draft.
  const input = document.querySelector<HTMLInputElement>("#message")
  if (input) input.value = ""
  if (local) void checkCache()
  render()
}
df$(document).on("change", (event) => {
  const field = event.target as HTMLInputElement
  if (field.id === "chat-engine") return switchEngine(field.value === "local")
  if (field.id === "teacher") {
    const teacher = field.value === "maxim" ? "maxim" : "anya"
    if (teacher !== s.teacher) {
      clearPractice()
      s.teacher = teacher
      localStorage.setItem("teacher", teacher)
      render()
      dialogs()
      void loadTeacher()
    }
  } else if (field.id === "topic") {
    filterLessons()
  } else if (field.id === "practice-mode") {
    const mode = initialMode(field.value)
    if (s.mode === mode) return
    s.mode = mode
    localStorage.setItem("practiceMode", s.mode)
    change("vocab")
  } else if (field.id === "scope" || field.id === "card-kind") {
    clearPractice()
    if (field.id === "scope") s.scope = field.value
    else {
      s.wordsOnly = field.value === "words"
      localStorage.setItem("wordsOnly", s.wordsOnly ? "yes" : "no")
    }
    s.cardQuery = ""
    s.current = s.all ? undefined : due()[0]
    newAttempt()
    stage()
    panel()
    if (s.all) df$("#word-search").prop("value", "")
  } else if (field.id === "translation") {
    s.translations = field.checked
    localStorage.setItem("translations", String(s.translations))
    panel()
    stage()
  } else if (field.id === "silence") {
    s.silence = Number(field.value)
    localStorage.setItem("silenceFrames", field.value)
    if (mic) notify(t("Applies next time the mic starts.", "Gilt ab dem nächsten Mikrofonstart."))
  } else if (field.id === "audio") {
    s.audio = field.value
    localStorage.setItem("volna:audio", s.audio)
  } else if (field.id === "speech-input") {
    s.input = field.value
    localStorage.setItem("volna:input", s.input)
    if (mic) notify(t("Applies next time the mic starts.", "Gilt ab dem nächsten Mikrofonstart."))
  } else if (field.id === "auto-speak") {
    s.autoSpeak = field.checked
    localStorage.setItem("volna:autoSpeak", s.autoSpeak ? "yes" : "no")
  } else if (field.dataset.voice?.startsWith("volna:voice:")) {
    localStorage.setItem(field.dataset.voice, field.value)
  }
})
df$(document).on("submit", (event) => {
  if ((event.target as HTMLFormElement).id === "lesson-composer") {
    event.preventDefault()
    const field = document.querySelector<HTMLInputElement>("#lesson-text")
    if (field && field.value.trim() && !s.checking && !s.live) {
      submitReply(field.value)
      field.value = ""
    }
    return
  }
  if ((event.target as HTMLFormElement).id !== "composer") return
  event.preventDefault()
  if (s.local && (s.busy || s.model !== "ready")) return
  const input = df$<HTMLInputElement>("#message")[0]
  const text = input.value.trim()
  if (text) {
    input.value = ""
    void sendChat(text)
  }
})
df$(document).on("keydown", (event) => {
  if ((event as KeyboardEvent).key === "Escape" && s.expanded) {
    s.expanded = false
    render()
  }
})
window.addEventListener("pagehide", () => {
  stopMic()
  stop()
  unloadModel()
})
setInterval(() => {
  if (s.page === "vocab" && !s.all && !s.current && due().length) {
    newAttempt()
    s.current = due()[0]
    render()
  }
}, 10000)
await sync().catch(() =>
  notify(
    browser
      ? t(
          "Local storage unavailable. Check site permissions.",
          "Lokaler Speicher nicht verfügbar. Websiteberechtigungen prüfen.",
        )
      : t("Backplane unavailable. Using offline audio.", "Backplane nicht verfügbar. Offline-Audio aktiv."),
  ),
)
if (!localStorage.getItem("volna:chat")) s.local = !s.providers?.chatReady
dialogs()
render()
let avatarGeneration = 0
async function loadTeacher() {
  const teacher = s.teacher,
    seq = ++avatarGeneration
  player.attach()
  avatar?.dispose()
  avatar = undefined
  const host = document.getElementById("avatar")!
  host.replaceChildren()
  host.dataset.teacher = teacher
  try {
    const { createAvatar } = await import("./avatar")
    if (seq !== avatarGeneration) return
    const a = await createAvatar(host, teacher)
    if (seq !== avatarGeneration) {
      a.dispose()
      return
    }
    avatar = a
    player.attach(a)
  } catch {
    if (seq === avatarGeneration)
      notify(t("WebGL unavailable. Showing a still portrait.", "WebGL nicht verfügbar. Standbild aktiv."))
  }
}
void loadTeacher()
