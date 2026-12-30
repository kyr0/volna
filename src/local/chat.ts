import { cachedLfm, clearLfmCache, loadLfm, type LoadProgress } from "./lfm"
import { Tutor, type Turn } from "./tutor"
import { s, panel, render, stage, transcript, t, notify } from "../ui"

let model: Tutor | undefined
let loading: AbortController | undefined
let translation: AbortController | undefined
let progress: LoadProgress | undefined

function refresh() {
  if (s.page === "chat" && s.local) {
    stage()
    panel()
  }
}

export async function checkCache() {
  const cached = await cachedLfm()
  if (s.model !== "idle" || s.modelCached === cached) return
  s.modelCached = cached
  refresh()
}

export function paintProgress(event = progress) {
  const meter = document.querySelector<HTMLProgressElement>("#load-progress")
  const label = document.getElementById("load-status")
  if (!event || !meter || !label) return
  const fraction = event.fraction
  if (fraction === undefined) meter.removeAttribute("value")
  else meter.value = fraction
  const status =
    event.kind === "bytes"
      ? event.fromCache
        ? t("Reading cache", "Aus dem Cache")
        : t("Downloading", "Download")
      : event.kind === "tensors"
        ? t("Preparing GPU", "GPU vorbereiten")
        : event.status === "warmup"
          ? t("Warming up", "Aufwärmen")
          : t("Starting WebGPU", "WebGPU starten")
  label.textContent = status + (fraction === undefined ? "" : " · " + Math.round(fraction * 100) + "%")
}

export async function loadModel(stop: () => void) {
  if (!s.local || s.model !== "idle") return
  const owner = (loading = new AbortController())
  s.model = "loading"
  s.modelError = ""
  progress = undefined
  refresh()
  try {
    const engine = await loadLfm({
      signal: owner.signal,
      onProgress: (event) => {
        if (!owner.signal.aborted) {
          progress = event
          paintProgress(event)
        }
      },
      onDeviceLost: () => {
        if (owner.signal.aborted) return
        if (s.local && s.page === "chat") stop()
        cancelTranslation()
        model = undefined
        s.model = "idle"
        s.modelError = t(
          "GPU connection lost. Reload the model.",
          "GPU-Verbindung verloren. Lade das Modell erneut.",
        )
        refresh()
      },
    })
    if (owner.signal.aborted) {
      engine.dispose()
      return
    }
    model = new Tutor(engine)
    s.model = "ready"
  } catch (e) {
    if (owner.signal.aborted) return
    s.model = "idle"
    s.modelError =
      e instanceof Error && /WebGPU (unavailable|requires)/.test(e.message)
        ? t(
            "WebGPU needs HTTPS or localhost and a compatible browser with graphics acceleration.",
            "WebGPU benötigt HTTPS oder localhost und einen kompatiblen Browser mit Grafikbeschleunigung.",
          )
        : t(
            "The model could not start. Check your connection, storage and GPU memory.",
            "Modellstart fehlgeschlagen. Prüfe Verbindung, Speicher und GPU.",
          )
  }
  refresh()
  if (s.model === "ready") document.getElementById("message")?.focus({ preventScroll: true })
  else void checkCache()
}

export function cancelTranslation() {
  translation?.abort()
  translation = undefined
  for (const turn of s.messages) turn.translating = undefined
}

export function unloadModel() {
  loading?.abort()
  loading = undefined
  cancelTranslation()
  const current = model
  model = undefined
  if (current) void current.dispose()
  s.model = "idle"
  s.modelError = ""
  refresh()
  void checkCache()
}

export async function removeModel() {
  if (s.model !== "idle") return
  await clearLfmCache()
  s.modelCached = false
  s.modelError = ""
  refresh()
}

// Start the GPU on the first hypothesis. Do not speak or display a speculative
// answer until the VAD endpoint and final recognition confirm the same input.
function propose(turn: Turn, signal: AbortSignal) {
  if (!model) throw new Error("No model loaded")
  const input = turn.user
  const owner = new AbortController()
  let latest = "",
    output: ((text: string) => void) | undefined
  const result = model.reply(
    s.messages.slice(0, -1),
    input,
    turn.teacher,
    s.scenario,
    AbortSignal.any([signal, owner.signal]),
    (text) => {
      latest = text
      output?.(text)
    },
  )
  // An abandoned hypothesis may reject before final recognition arrives.
  void result.catch(() => {})
  return {
    turn,
    input,
    owner,
    commit(update: (text: string) => void) {
      output = update
      if (latest) update(latest)
      return result
    },
  }
}
let candidate: ReturnType<typeof propose> | undefined
let next = 0
export function speculate(turn: Turn, signal: AbortSignal) {
  if (!model || !turn.user || signal.aborted || (candidate?.turn === turn && candidate.input === turn.user))
    return
  if (candidate?.turn === turn && performance.now() < next) return
  candidate?.owner.abort()
  next = performance.now() + 360
  candidate = propose(turn, signal)
}

export async function answer(turn: Turn, signal: AbortSignal, speak: (text: string) => void) {
  try {
    let draft = candidate
    candidate = undefined
    if (draft?.turn !== turn || draft.input !== turn.user) {
      draft?.owner.abort()
      draft = propose(turn, signal)
    }
    const result = await draft.commit((text) => {
      if (signal.aborted) return
      speak(text)
      turn.reply = text
      transcript()
      const subtitle = document.getElementById("russian")
      if (subtitle) subtitle.textContent = text
    })
    signal.throwIfAborted()
    Object.assign(turn, result, { complete: true })
  } catch (error) {
    if (signal.aborted) return
    turn.failed = true
    turn.reply = ""
    notify(
      error instanceof RangeError
        ? t("Message too long. Try a shorter sentence.", "Nachricht zu lang. Versuche einen kürzeren Satz.")
        : t(
            "Could not generate an answer. Try reloading the model.",
            "Keine Antwort. Lade das Modell erneut.",
          ),
    )
  } finally {
    if (!signal.aborted) {
      s.busy = false
      render()
    }
  }
}

export async function translateTurn(index: number) {
  const turn = s.messages[index],
    lang = s.lang
  if (!s.local || !turn?.complete || !model || s.busy || turn.translating) return
  cancelTranslation()
  if (turn.translations?.[lang]) {
    turn.hidden = !turn.hidden
    transcript(false)
    stage()
    return
  }
  const owner = (translation = new AbortController())
  turn.translating = lang
  transcript(false)
  try {
    const gloss = await model.translate(turn.reply, lang, owner.signal)
    if (owner.signal.aborted) return
    turn.translations = { ...turn.translations, [lang]: gloss }
    turn.hidden = false
  } catch {
    if (!owner.signal.aborted)
      notify(t("Translation unavailable. Try again.", "Übersetzung nicht verfügbar. Versuche es erneut."))
  } finally {
    if (!owner.signal.aborted) {
      translation = undefined
      turn.translating = undefined
      transcript(false)
      stage()
    }
  }
}
