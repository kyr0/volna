import { speechLibrary, voiceKey } from "./local/speech"
import { languages } from "./local/language"
import type { Turn } from "./local/tutor"
import { browser } from "./runtime"
import { Dialogue, teachers, version, type Teacher } from "./learning/dialogue"
import { alternatives, exercise, initialMode, modes, rotation } from "./learning/practice"
import { df$ } from "defuss-query"
import { morph } from "defuss-morph"
import {
  BookOpen,
  MessagesSquare,
  Layers,
  Settings2,
  Globe,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Bookmark,
  BookmarkCheck,
  AudioLines,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Send,
  RotateCcw,
  Check,
  Square,
  X,
  ArrowRight,
  Headphones,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Download,
  Power,
  Languages,
} from "lucide"
import {
  lessons,
  roles,
  topics,
  topicOf,
  cardsFor,
  exampleFor,
  picture,
  spokenWords,
  phrases,
  words,
  matchesCard,
  matchingLessons,
  type Native,
  type Phrase,
} from "./learning/content"
import { review, type Rating, type Review } from "../vendor/defuss-backplane/src/russian/schedule"
import type { Providers } from "../vendor/defuss-backplane/src/russian/providers"
import { Playback } from "./voice/playback"
const icons = {
  BookOpen,
  MessagesSquare,
  Layers,
  Settings2,
  Globe,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Bookmark,
  BookmarkCheck,
  AudioLines,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Send,
  RotateCcw,
  Check,
  Square,
  X,
  ArrowRight,
  Headphones,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Download,
  Power,
  Languages,
}
type Icon = keyof typeof icons
export const icon = (name: Icon) =>
  `<svg key="icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="20" height="20" data-icon="${name}">${icons[
    name
  ]
    .map(
      ([tag, props]) =>
        `<${tag} ${Object.entries(props)
          .map(([k, v]) => `${k}="${v}"`)
          .join(" ")}></${tag}>`,
    )
    .join("")}</svg>`
const esc = (v: string) =>
  v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
const btn = (a: string, html: string, variant = "ghost", attrs = "") =>
  `<button type="button" key="action-${a}" class="btn" data-action="${a}" data-variant="${variant}" ${attrs}>${html}</button>`
const ib = (a: string, i: Icon, label: string, attrs = "", variant = "ghost") =>
  btn(a, icon(i), variant, `data-size="icon" aria-label="${label}" title="${label}" ${attrs}`)
const badge = (label: string) => `<span class="badge" data-variant="secondary">${label}</span>`
const trigger = (id: string) => `aria-controls="${id}" aria-haspopup="dialog"`
const two = (n: number) => String(n).padStart(2, "0")
const set = (target: string, html: string) => {
  morph(df$<HTMLElement>(target)[0], html)
}
export const player = new Playback()
export type Page = "lessons" | "chat" | "vocab"
export const pages: Page[] = ["lessons", "chat", "vocab"]
const selected = Math.max(
  0,
  lessons.findIndex((l) => l.id === localStorage.getItem("lesson")),
)
export const s = {
  page: "lessons" as Page,
  lang: (localStorage.getItem("native") === "de" ? "de" : "en") as Native,
  lesson: selected,
  dialogue: new Dialogue(lessons[selected]),
  teacher: (localStorage.getItem("teacher") === "maxim" ? "maxim" : "anya") as Teacher,
  choiceHint: localStorage.getItem("choiceHint") !== "hide",
  line: 0,
  translations: localStorage.getItem("translations") !== "false",
  audio:
    localStorage.getItem("volna:audio") ?? (localStorage.getItem("cache") === "yes" ? "local" : "device"),
  input: localStorage.getItem("volna:input") ?? "device",
  speechStatus: "",
  autoSpeak: localStorage.getItem("volna:autoSpeak") !== "no",
  silence: [10, 16, 25].find((n) => String(n) === localStorage.getItem("silenceFrames")) ?? 16,
  providers: undefined as Providers["status"] | undefined,
  reviews: new Map<string, Review>(),
  current: undefined as Phrase | undefined,
  scope: "",
  cardQuery: "",
  mode: initialMode(localStorage.getItem("practiceMode")),
  cursor: Math.max(0, Number.parseInt(localStorage.getItem("mixedCursor") ?? "0", 10) || 0) % rotation.length,
  checked: undefined as boolean | undefined,
  answer: "",
  skipped: false,
  attempt: 0,
  keys: localStorage.getItem("cyrillicKeys") === "yes",
  wordsOnly: localStorage.getItem("wordsOnly") === "yes",
  checking: false,
  revealed: false,
  grading: false,
  all: false,
  playing: false,
  paused: false,
  busy: false,
  expanded: false,
  live: "",
  heard: "",
  recording: false,
  messages: [] as Turn[],
  local: localStorage.getItem("volna:chat") !== "api",
  model: "idle" as "idle" | "loading" | "ready",
  modelCached: false,
  modelError: "",
  custom: [] as Phrase[],
  chatDeck: [] as Phrase[],
  previousForms: new Set<string>(),
  collecting: false,
  scenario: undefined as (typeof lessons)[number] | undefined,
  take: false,
}
export const t = (en: string, de: string) => (s.lang === "en" ? en : de)
export const lesson = () => lessons[s.lesson]
export const current = () => version(lesson().lines[s.line], s.teacher)
const all = () => {
  if (s.scope === "chat") return s.chatDeck
  if (s.scope === "custom") return s.custom
  const list = cardsFor(s.scope, lesson(), s.reviews, s.wordsOnly)
  return s.scope ? list : [...list, ...s.custom]
}
export const due = () =>
  all()
    .filter((p) => (s.reviews.get(p.id)?.due ?? 0) <= Date.now())
    .sort((a, b) => (s.reviews.get(a.id)?.due ?? Infinity) - (s.reviews.get(b.id)?.due ?? Infinity))
let hide: ReturnType<typeof setTimeout>
export function notify(message: string) {
  const notice = df$<HTMLElement>("#notice")
  notice.text(message).prop("hidden", false)
  clearTimeout(hide)
  hide = setTimeout(() => notice.prop("hidden", true), 5400)
}
export function nav() {
  document.documentElement.lang = s.lang
  const entries: [Page, Icon, string][] = [
    ["lessons", "BookOpen", t("Lessons", "Lektionen")],
    ["chat", "MessagesSquare", t("Free chat", "Freier Chat")],
    ["vocab", "Layers", t("Vocabulary", "Vokabeln")],
  ]
  set(
    "#top",
    `<div id="brand"><img src="mark.svg" width="39" height="39" alt="">Volna</div>
  <nav class="flex items-center gap-1" aria-label="Main">${entries.map(([key, i, title]) => btn(key, icon(i) + title, s.page === key ? "secondary" : "ghost", s.page === key ? 'aria-current="page"' : "")).join("")}</nav>
  <div id="tools" class="flex items-center gap-2">${btn("language", icon("Globe") + s.lang.toUpperCase() + icon("ChevronDown"), "ghost", trigger("language"))}<span></span>${ib("settings", "Settings2", t("Settings", "Einstellungen"), trigger("settings"))}</div>`,
  )
  let eyebrow = t("SPEAKING PRACTICE", "SPRECHTRAINING"),
    title = t("Free chat", "Freier Chat"),
    controls = btn("reset", icon("RotateCcw") + t("New chat", "Neuer Chat"), "outline")
  if (s.page === "chat" && s.local) eyebrow = t("LOCAL CHAT · A1–A2", "LOKALER CHAT · A1–A2")
  if (s.page === "lessons") {
    eyebrow =
      t("LESSON ", "LEKTION ") +
      two(s.lesson + 1) +
      ` <span>/ ${two(lessons.length)} · ${topicOf(lesson())[s.lang]}</span>`
    title = "<span>" + lesson()[s.lang] + "</span>" + badge("A1")
    controls =
      btn("choose", icon("LayoutGrid") + t("All lessons", "Alle Lektionen"), "outline", trigger("choose")) +
      ib(
        "prevLesson",
        "ChevronLeft",
        t("Previous lesson", "Vorige Lektion"),
        s.lesson === 0 ? "disabled" : "",
        "outline",
      ) +
      ib(
        "nextLesson",
        "ChevronRight",
        t("Next lesson", "Nächste Lektion"),
        s.lesson === lessons.length - 1 ? "disabled" : "",
        "outline",
      )
  } else if (s.page === "vocab") {
    eyebrow = t("SPACED REPETITION", "VERTEILTES LERNEN")
    title = t("Vocabulary", "Vokabeln")
    controls = btn(
      "browse",
      icon(s.all ? "ArrowLeft" : "Layers") + (s.all ? t("Review", "Lernen") : t("All cards", "Alle Karten")),
      "outline",
    )
  }
  set(
    "#heading",
    `<div id="heading-title">${s.page === "lessons" ? btn("scene", `<img src="scenes/${lesson().id}.svg" alt="" key="scene-${lesson().id}">`, "ghost", trigger("scene") + ` aria-label="${t("View scene", "Szene ansehen")}"`) : ""}<div><div class="overline">${eyebrow}</div><h1>${title}</h1>${s.page === "lessons" ? `<small lang="ru" id="lesson-ru">${esc(lesson().ru)}</small>` : ""}</div></div><div class="flex gap-2 items-center">${controls}</div>`,
  )
}
export function stage() {
  const name = teachers[s.teacher][s.lang]
  document
    .getElementById("stage")!
    .setAttribute("aria-label", name + t(", Russian teacher", ", Russischunterricht"))
  const pick = `<label class="badge"><span id="dot"></span><select id="teacher" class="select" aria-label="${t("Teacher", "Lehrkraft")}">${(["anya", "maxim"] as const).map((key) => `<option value="${key}" ${s.teacher === key ? "selected" : ""}>${teachers[key][s.lang]} · ${t("AI tutor", key === "anya" ? "KI-Tutorin" : "KI-Tutor")}</option>`).join("")}</select>${icon("ChevronDown")}</label>`
  set(
    "#stageTop",
    `${pick}${ib("expand", s.expanded ? "Minimize2" : "Maximize2", s.expanded ? t("Minimize", "Verkleinern") : t("Expand", "Vergrößern"))}`,
  )
  df$("#teacher").prop("value", s.teacher)
  const p = s.page === "lessons" ? current() : s.page === "vocab" ? s.current : undefined
  const isLesson = s.page === "lessons",
    isChat = s.page === "chat"
  const hide = recallHidden() && p
  const ru = hide
    ? hide[s.lang]
    : (p?.ru ?? (isChat ? s.messages.at(-1)?.reply || (!s.messages.length ? "Давай поговорим!" : "") : ""))
  const reference = hide && exerciseNow() === "choice" && s.choiceHint
  const sub = reference
    ? hide.ru
    : p
      ? s.translations && (isLesson || s.revealed)
        ? p[s.lang]
        : ""
      : isChat && !s.messages.length
        ? t("Let’s talk!", "Lass uns reden!")
        : ""
  const gloss = isChat && s.local ? s.messages.at(-1) : undefined
  const subtitle = gloss && !gloss.hidden ? gloss.translations?.[s.lang] : sub
  const setup = isChat && s.local && s.model !== "ready"
  const prev = ib(
    "prev",
    "SkipBack",
    t("Previous line", "Voriger Satz"),
    s.line === 0 || s.live || s.checking ? "disabled" : "",
  )
  const next = ib(
    "next",
    "SkipForward",
    t("Next line", "Nächster Satz"),
    s.line >= s.dialogue.lastVisible || s.live || s.checking ? "disabled" : "",
  )
  const play = ib(
    "play",
    s.playing && !s.paused ? "Pause" : "Play",
    s.playing && !s.paused ? t("Pause", "Pause") : t("Play", "Abspielen"),
    s.page !== "chat" && (s.live || s.checking) ? "disabled" : "",
  )
  const mic = btn(
    "mic",
    icon(s.live ? "MicOff" : "Mic") +
      (s.live ? t("End voice chat", "Mikrofon aus") : t("Start voice chat", "Sprachchat starten")),
    "default",
  )
  const speed = btn("speed", player.rate + "×", "ghost", `aria-label="${t("Playback speed", "Tempo")}"`)
  const volume = ib(
    "mute",
    player.muted ? "VolumeX" : "Volume2",
    player.muted ? t("Unmute", "Ton an") : t("Mute", "Ton aus"),
  )
  set(
    "#overlay",
    `<div id="speech-status" role="status">${esc(s.speechStatus)}</div><div id="subtitles"><div lang="${hide ? s.lang : "ru"}" id="russian">${esc(ru)}</div>${isChat && subtitle ? `<span class="local-sub" lang="${s.lang}">${esc(subtitle)}</span>` : subtitle ? btn(reference ? "hear-reference" : "translate", esc(subtitle) + (isChat ? "" : icon("Volume2")), "ghost", isChat ? "disabled" : "") : ""}</div>
 ${isLesson ? `<div id="track"><progress class="progress" max="${lesson().lines.length}" value="${s.line + 1}" data-size="xs" aria-label="Line"></progress><span>${s.line + 1} / ${lesson().lines.length}</span></div>` : ""}
 <div id="transport" class="flex items-center justify-between">${speed}<div class="flex items-center gap-3">${isLesson ? prev + play + next : isChat ? (setup ? badge("LFM2.5 · 230M") : mic + (!s.recording && (s.busy || s.playing) ? ib("stop", "Square", t("Stop reply", "Antwort stoppen")) : "")) : p ? play : ""}</div>${volume}</div>`,
  )
}
function options(includeLesson = false) {
  const collections = includeLesson
    ? (s.chatDeck.length ? `<option value="chat">${t("This chat", "Dieser Chat")}</option>` : "") +
      (s.custom.length ? `<option value="custom">${t("New chat words", "Neue Chatwörter")}</option>` : "")
    : ""
  return `<option value="">${t("All topics", "Alle Themen")}</option>${collections}${includeLesson ? `<option value="lesson">${t("Current lesson", "Aktuelle Lektion")} · ${lesson()[s.lang]}</option>` : ""}${topics.map((topic) => `<option value="${topic.id}">${topic[s.lang]}</option>`).join("")}`
}
const search = (id: string, label: string, query = "") =>
  `<input class="input" type="search" id="${id}" aria-label="${label}" placeholder="${label}" value="${esc(query)}" autocomplete="off">`
const noHits = () =>
  `<p role="status">${t("No matches. Try a different word or topic.", "Keine Treffer. Versuche ein anderes Wort oder Thema.")}</p>`
function lessonOptions() {
  return `<select id="topic" class="select" aria-label="${t("Lesson topic", "Thema der Lektion")}">${options()}</select>
 ${search("lesson-search", t("Search in Russian, English or German", "Auf Russisch, Englisch oder Deutsch suchen"))}
 <div id="choices">${lessons
   .map((l, i) =>
     btn(
       "choose-" + i,
       `<img class="scene-thumb" src="scenes/${l.id}.svg" loading="lazy" decoding="async" alt=""><span class="index">${two(i + 1)}</span><span class="choice-text">${l[s.lang]}<small lang="ru">${l.ru}</small></span>` +
         (i === s.lesson ? icon("Check") : ""),
       i === s.lesson ? "secondary" : "ghost",
       "data-dialog-close",
     ),
   )
   .join("")}
 <div id="no-lessons" hidden>${noHits()}</div></div>`
}
export function filterLessons() {
  const matches = new Set(
    matchingLessons(
      df$<HTMLSelectElement>("#topic")[0].value,
      df$<HTMLInputElement>("#lesson-search")[0].value,
    ),
  )
  document.querySelectorAll<HTMLButtonElement>("#choices button").forEach((el, i) => {
    el.hidden = !matches.has(i)
  })
  df$("#no-lessons").prop("hidden", matches.size !== 0)
  document.getElementById("choices")!.scrollTop = 0
}
export function dialog(id: string) {
  const el = document.getElementById(id) as HTMLDialogElement & { api: { setState(s: string): void } }
  if (id === "choose") {
    df$("#topic").prop("value", "")
    df$("#lesson-search").prop("value", "")
    filterLessons()
  }
  el.api.setState("open")
  if (id === "choose")
    document.querySelector(`[data-action="choose-${s.lesson}"]`)?.scrollIntoView({ block: "nearest" })
}
export function previewChat(forms: string[]) {
  const known = new Set([...words, ...s.custom].map((p) => p.ru.toLowerCase()))
  const unknown = forms.filter((form) => !known.has(form))
  const label = unknown.length ? t("Save and practice", "Speichern und üben") : t("Practice", "Üben")
  const info = unknown.length
    ? t(
        "Only the new words below go to your chat model for translation. This can incur fees. Cards are saved locally.",
        "Nur die neuen Wörter unten gehen zur Übersetzung an dein Chatmodell. Dabei können Kosten entstehen. Die Karten werden lokal gespeichert.",
      )
    : t("All of these words are already in your deck.", "Alle Wörter sind schon in deinem Wortschatz.")
  const cover =
    s.scenario ??
    lessons
      .map((l) => ({ l, n: spokenWords(l).filter((p) => forms.includes(p.ru.toLowerCase())).length }))
      .sort((a, b) => b.n - a.n)[0].l
  set(
    "#collect .dialog-body",
    `<img src="scenes/${cover.id}.svg" alt=""><strong>${forms.length} ${t("words", "Wörter")} · ${unknown.length} ${t("new", "neu")}</strong><p>${info}</p><p lang="ru" class="new-words">${esc((unknown.length ? unknown : forms).join(" · "))}</p>${btn("collect-now", label + icon("ArrowRight"), "default", "data-dialog-close")}`,
  )
  dialog("collect")
}
export function dialogs() {
  df$("#dialogs").empty()
  const modal = (id: string, title: string, html: string) =>
    `<dialog class="dialog" id="${id}" role="dialog" aria-modal="true" aria-labelledby="${id}-title"><div class="dialog-content"><div class="dialog-header flex items-center justify-between"><h2 class="dialog-title" id="${id}-title">${title}</h2>${ib("close", "X", t("Close", "Schließen"), "data-dialog-close")}</div><div class="dialog-body">${html}</div></div></dialog>`
  const choice = (a: string, text: string, chosen: boolean) =>
    btn(a, text + (chosen ? icon("Check") : ""), chosen ? "secondary" : "ghost", "data-dialog-close")
  const providers = s.providers
  const lines = [
    [t("Speech recognition", "Spracherkennung"), providers?.asrReady, providers?.asr],
    ["Chat", providers?.chatReady, providers?.chat],
    [t("Speech", "Stimme"), providers?.ttsReady, providers?.tts],
  ]
  const settings = `<label class="label" for="speech-input">${t("Voice input", "Spracheingabe")}</label>
 <select id="speech-input" class="select"><option value="device" ${s.input === "device" ? "selected" : ""}>TinyASR · ${t("Prefer Russian", "Russisch bevorzugen")}</option><option value="ru" ${s.input === "ru" ? "selected" : ""}>TinyASR · ${t("Russian only", "Nur Russisch")}</option><option value="api" ${s.input === "api" ? "selected" : ""}>ASR · API</option><option value="record" ${s.input === "record" ? "selected" : ""}>${t("Record only · practice", "Nur aufnehmen · Übungen")}</option></select>
 <label class="label" for="audio">${t("Read aloud", "Vorlesen")}</label>
 <select id="audio" class="select"><option value="device" ${s.audio === "device" ? "selected" : ""}>Vanya / Kitten · ${t("On device", "Auf dem Gerät")}</option><option value="auto" ${s.audio === "auto" ? "selected" : ""}>TTS · API</option><option value="local" ${s.audio === "local" ? "selected" : ""}>${t("Recordings for lessons and cards", "Aufnahmen für Lektionen und Karten")}</option></select>
 <label class="label"><input class="switch" type="checkbox" id="auto-speak" ${s.autoSpeak ? "checked" : ""}>${t("Read chat replies automatically", "Chatantworten automatisch vorlesen")}</label>
 <details id="voice-picker"><summary>${t("Local voices", "Lokale Stimmen")} · ${teachers[s.teacher][s.lang]}</summary><div id="voice-options"></div></details>
 <p>${t("On-device chat always uses local speech. First use downloads models from Hugging Face. Microphone ≈36 MB for Russian practice or ≈68 MB for multilingual chat. Speech ≈58 MB for Russian, 11 MB for German and 23 MB for English.", "Lokaler Chat nutzt immer lokale Sprache. Modelle kommen beim ersten Einsatz von Hugging Face. Mikrofon ca. 36 MB für Russisch oder 68 MB für mehrsprachigen Chat. Stimmen ca. 58 MB für Russisch, 11 MB für Deutsch und 23 MB für Englisch.")}</p>
 <label class="label" for="silence">${t("Pause to end a turn", "Pause bis zum Satzende")}</label>
 <select id="silence" class="select">${[10, 16, 25].map((n, i) => `<option value="${n}" ${s.silence === n ? "selected" : ""}>${[t("Fast", "Kurz"), t("Balanced", "Mittel"), t("Extra time", "Lang")][i]} · ${n * 32} ms</option>`).join("")}</select>
 <h3>${t("Voice services", "Sprachdienste")}</h3>
 ${lines.map(([label, ready, name]) => `<p class="service"><strong>${label}</strong>${badge(ready ? esc(String(name)) : t("Not configured", "Nicht eingerichtet"))}</p>`).join("")}
 ${browser ? browser.providerFields(s.lang) : ` <p>${t("Set OPENAI_API_KEY in .env and restart Bun, or set your own ASR_URL, LLM_URL and TTS_URL. See PROVIDERS.md.", "OPENAI_API_KEY in .env setzen und Bun neu starten. Eigene Endpunkte über ASR_URL, LLM_URL und TTS_URL einrichten. Siehe PROVIDERS.md.")}</p>`}
 <p>${t("Silero detects speech on this device. API chat sends text to the configured model. API speech services receive audio or text when selected. Partial transcripts can trigger billable requests. All tutor voices are AI-generated.", "Silero erkennt Sprache lokal. Im API-Chat erhält das Modell Text. Ausgewählte API-Sprachdienste erhalten Audio oder Text. Zwischenergebnisse können Kosten auslösen. Alle Stimmen sind KI-generiert.")}</p>
 <p class="credits"><a href="tts/licenses/Dialogs-OpenRAIL.txt" target="_blank" rel="noreferrer">Vanya OpenRAIL</a> · <a href="tts/licenses/README.txt" target="_blank" rel="noreferrer">TTS</a> · <a href="tts/source.tar.gz" download>eSpeak GPL</a> · <a href="asr/source.tar.gz" download>TinyASR</a> · <a href="lid-notice.txt" target="_blank" rel="noreferrer">defuss-lid</a></p>
 <p class="credits">${t("Illustrations adapted from", "Illustrationen nach")} <a href="https://github.com/jdecked/twemoji" rel="noreferrer" target="_blank">Twemoji</a> © Twitter &amp; contributors · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>`
  set(
    "#dialogs",
    modal("collect", t("Words from this chat", "Wörter aus diesem Chat"), "") +
      modal(
        "scene",
        lesson()[s.lang],
        `<img src="scenes/${lesson().id}.svg" alt=""><h3 lang="ru">${lesson().ru}</h3>${btn("study-words", icon("Layers") + spokenWords(lesson()).length + t(" words", " Wörter"), "default", "data-dialog-close")}`,
      ) +
      modal("choose", t("All lessons", "Alle Lektionen"), lessonOptions()) +
      modal(
        "language",
        t("Translation language", "Übersetzungssprache"),
        choice("en", "English", s.lang === "en") + choice("de", "Deutsch", s.lang === "de"),
      ) +
      modal("settings", t("Settings", "Einstellungen"), settings),
  )
  const picker = document.querySelector<HTMLDetailsElement>("#voice-picker")!
  picker.ontoggle = async () => {
    if (!picker.open) return
    try {
      const { voices, speakers } = await speechLibrary()
      if (!picker.isConnected) return
      const defaults = s.teacher === "anya" ? "F" : "M"
      set(
        "#voice-options",
        languages
          .map((lang) => {
            const key = voiceKey(s.teacher, lang)
            const current = localStorage.getItem(key)
            const names = voices[lang]
              .map(
                (name) =>
                  `<option value="${esc(name)}" ${name === current ? "selected" : ""}>${esc(name)}</option>`,
              )
              .join("")
            return `<label class="label" for="voice-${lang}">${lang.toUpperCase()}</label><select class="select" id="voice-${lang}" data-voice="${key}"><option value="">Auto · ${speakers[lang][defaults][0]}</option>${names}</select>`
          })
          .join(""),
      )
    } catch {
      notify(t("Voice list unavailable.", "Stimmen nicht verfügbar."))
    }
  }
  browser?.bindProviders(() => location.reload())
}
function lines() {
  const d = s.dialogue,
    name = teachers[s.teacher][s.lang],
    busy = !!s.live || s.checking
  const role = (i: number) =>
    lesson().speakers[i % 2] === "anya"
      ? t("Teacher", "Lehrkraft")
      : roles[lesson().speakers[i % 2]][s.lang === "en" ? 0 : 1]
  function reference(i: number) {
    const p = version(lesson().lines[i], s.teacher),
      mine = i % 2 === 1,
      saved = s.reviews.has(p.id)
    const label = mine ? t("Suggested reply", "Deine Antwort") : name
    const align = mine ? 'data-align="end"' : ""
    return `<div class="session-item line" data-current="${s.line === i}" data-message-id="${p.id}" key="${p.id}">
  <div class="message" ${align} data-size="sm">
   ${mine ? "" : `<div class="message-avatar"><span class="avatar"><img class="avatar-image" src="avatar/${teachers[s.teacher].poster}.webp" alt=""></span></div>`}
   <div class="message-content">
    <div class="message-header"><span class="message-name">${label}</span><span class="speaker">${role(i)}</span></div>
    <button type="button" class="bubble" ${align} data-variant="${mine ? "tinted" : "outline"}" data-action="line-${i}" ${s.line === i ? 'aria-current="true"' : ""} ${busy ? "disabled" : ""} title="${t("Listen in Russian", "Auf Russisch anhören")}">
     <span class="bubble-content">${icon(s.line === i && s.playing ? "AudioLines" : "Volume2")}<span class="phrasing"><strong lang="ru">${esc(p.ru)}</strong>${s.translations ? `<span>${esc(p[s.lang])}</span>` : ""}</span></span>
    </button>
   </div>
   ${ib("save-" + i, saved ? "BookmarkCheck" : "Bookmark", saved ? t("Saved to vocabulary", "Gespeichert") : t("Save to vocabulary", "Als Vokabel speichern"), `aria-pressed="${saved}"`)}
  </div></div>`
  }
  const rows: string[] = []
  for (let i = 0; i < lesson().lines.length && i <= d.turn; i += 2) {
    rows.push(reference(i))
    d.replies.forEach((reply, idx) => {
      if (reply.line !== i + 1) return
      const label = reply.audio ? t("You · Voice", "Du · Sprache") : t("You", "Du")
      const replay = reply.audio
        ? ib("take-" + idx, "Headphones", t("Replay my voice", "Aufnahme anhören"), busy ? "disabled" : "")
        : ""
      const missing =
        s.input !== "record"
          ? t("No words recognized", "Nichts erkannt")
          : t("Recorded locally · ASR off", "Lokal aufgenommen · ASR aus")
      rows.push(`<div class="session-item reply" data-message-id="reply-${idx}" key="reply-${idx}" data-match="${reply.matched}"><div class="message" data-align="end">
    <div class="message-content">
      <div class="message-header"><span class="message-name">${label}</span>${reply.matched ? icon("CheckCircle2") : ""}</div>
      <div class="bubble" data-align="end"><div class="bubble-content"><span lang="${reply.text ? "ru" : s.lang}">${esc(reply.text || missing)}</span>${replay}</div></div>
    </div>
    ${reply.accepted ? ib("line-" + reply.line, "Volume2", t("Hear the suggested reply", "Vorschlag anhören"), busy ? "disabled" : "") : ""}
   </div></div>`)
    })
  }
  if (!d.finished) {
    if (busy && s.heard)
      rows.push(
        `<div class="session-item" key="draft"><div class="message" data-align="end"><div class="bubble" data-align="end" data-variant="secondary"><div class="bubble-content" lang="ru" id="heard">${esc(s.heard)}</div></div></div></div>`,
      )
    if (d.retry)
      rows.push(
        `<div class="session-item retry" key="retry-${d.turn}">${t("Try again or continue", "Nochmal versuchen oder weiter")} ${btn("accept-reply", t("Continue", "Weiter") + icon("ArrowRight"), "outline", busy ? "disabled" : "")}</div>`,
      )
    rows.push(reference(d.turn + 1))
  }
  const progress = `<span class="badge" data-variant="secondary">${Math.min(d.turn / 2 + 1, lesson().lines.length / 2)} / ${lesson().lines.length / 2}</span>`
  const restart = ib("restart-lesson", "RotateCcw", t("Restart lesson", "Lektion neu starten"))
  const toggle = `<div class="switch-item flex items-center gap-2"><label for="translation">${t("Translation", "Übersetzung")}</label><input id="translation" type="checkbox" class="switch" role="switch" ${s.translations ? "checked" : ""}></div>`
  const wordsButton = btn("study", icon("Layers") + t("Words", "Wörter"), "ghost")
  const mic = ib(
    "mic",
    s.live ? "MicOff" : "Mic",
    s.live ? t("Stop", "Stopp") : t("Speak your reply", "Antwort sprechen"),
    `aria-pressed="${!!s.live}" ${s.checking ? "disabled" : ""}`,
    s.live ? "destructive" : "secondary",
  )
  const composer = `<form id="lesson-composer" aria-label="${t("Your reply", "Deine Antwort")}">
    ${mic}
    <input id="lesson-text" type="text" name="answer" class="input" lang="ru" aria-label="${t("Your answer in Russian", "Deine Antwort auf Russisch")}" placeholder="${busy ? esc(s.live || t("Transcribing…", "Transkription…")) : t("Type in Russian…", "Auf Russisch schreiben…")}" value="${esc(d.draft)}" autocomplete="off" maxlength="320" ${busy ? "disabled" : ""}>
    <button class="btn" type="submit" data-size="icon" aria-label="${t("Send", "Senden")}" ${busy ? "disabled" : ""}>${icon("Send")}</button>
    </form>`
  const done = `<div class="lesson-done" role="status">${icon("CheckCircle2")}${t("Lesson complete", "Lektion abgeschlossen")}
    ${s.lesson < lessons.length - 1 ? btn("nextLesson", t("Next lesson", "Nächste Lektion") + icon("ArrowRight"), "default") : btn("choose", t("All lessons", "Alle Lektionen"), "default")}</div>`
  return `<div class="card-header"><div class="lesson-label"><h2 class="card-title">${t("Dialogue", "Dialog")}</h2>${progress}</div>${toggle}</div>
    <section class="session" id="lesson-session" key="session-${lesson().id}" aria-label="${name}" data-default-position="end" data-animate="slide">
      <div class="session-viewport" id="rows" aria-label="${t("Messages", "Nachrichten")}">
        <div class="session-content" role="log" aria-relevant="additions">${rows.join("")}</div>
        <button type="button" class="session-scroll-button" data-to="end" aria-label="${t("Latest message", "Letzte Nachricht")}"></button>
      </div>
      <div class="session-footer">
        ${s.live ? '<progress class="progress" id="level" max="1" value="0" aria-label="Microphone"></progress>' : ""}
        ${d.finished ? done : composer}
        <div class="lesson-tools">${wordsButton}${restart}</div>
      </div>
    </section>`
}
const duration = (ms: number) =>
  ms < 86400000
    ? Math.max(1, Math.round(ms / 60000)) + " min"
    : Number((ms / 86400000).toFixed(1)) + t(" d", " T.")
export const exerciseNow = () => exercise(s.mode, s.cursor)
export const recallHidden = () => s.page === "vocab" && !s.all && !s.revealed && exerciseNow() !== "read"

function practiceSelect() {
  const labels = {
    mixed: t("Mixed practice", "Gemischtes Üben"),
    choice: t("Multiple choice", "Multiple Choice"),
    type: t("Typing", "Schreiben"),
    speak: t("Speaking", "Sprechen"),
    read: t("Reading", "Lesen"),
  }
  return `<select id="practice-mode" class="select" aria-label="${t("Practice mode", "Übungsmodus")}">${modes.map((m) => `<option value="${m}">${labels[m]}</option>`).join("")}</select>`
}
function deckHeader(title: string, count: string) {
  const filter = `<select id="card-kind" class="select" aria-label="${t("Card type", "Kartentyp")}"><option value="all">${t("All cards", "Alle Karten")}</option><option value="words">${t("Words only", "Nur Wörter")}</option></select>`
  return `<div class="card-header">${s.all ? `<h2 class="card-title">${title}</h2>` : practiceSelect()}${badge(count)}</div>
 <div id="deck-tools"><div class="scope-row"><select class="select" aria-label="${t("Vocabulary topic", "Thema der Vokabeln")}" id="scope">${options(true)}</select>${filter}</div>${s.all ? search("word-search", t("Search cards", "Karten suchen"), s.cardQuery) : ""}</div>`
}
const pic = (p: Phrase, large = false) =>
  `<img key="picture-${p.id}" class="${large ? "flash-art" : "card-thumb"}" src="${picture(p).slice(1)}" alt="" ${large ? "" : 'loading="lazy" decoding="async"'}>`
export function filterCards() {
  const filtered = all().filter((p) => matchesCard(p, s.cardQuery))
  set(
    "#list",
    filtered
      .map((p) =>
        btn(
          "listen-" + p.id,
          pic(p) +
            `<span class="phrasing"><strong lang="ru">${esc(p.ru)}</strong><span>${esc(p[s.lang])}</span></span>` +
            icon("Volume2"),
        ),
      )
      .join("") || noHits(),
  )
  df$("#panel .card-header .badge").text(String(filtered.length))
  document.getElementById("list")!.scrollTop = 0
}

function cue(p: Phrase) {
  const hide = recallHidden()
  const hint = exampleFor(p, s.scope, lesson())
  const busy = s.live || s.checking || s.grading ? "disabled" : ""
  const audio = (native: boolean) =>
    ib(
      native ? "translate" : "listen-" + p.id,
      "Volume2",
      native
        ? t("Listen to translation", "Übersetzung anhören")
        : t("Listen in Russian", "Auf Russisch anhören"),
      busy,
      "secondary",
    )
  const context =
    hint && s.revealed
      ? `<div class="examples">${btn("context", icon("Volume2") + esc(hint.line.ru), "ghost", 'lang="ru" ' + busy)}${btn("context-native", icon("Volume2") + esc(hint.line[s.lang]), "ghost", `lang="${s.lang}" ` + busy)}</div>`
      : hide && hint
        ? `<p class="cloze" lang="ru">${esc(hint.blank)}</p>`
        : ""
  const choice = hide && exerciseNow() === "choice"
  const hintRow = choice
    ? `<div class="answer-row russian-hint">
    ${s.choiceHint ? `<h3 lang="ru">${esc(p.ru)}</h3>${audio(false)}` : ""}
    ${btn("toggle-hint", s.choiceHint ? t("Hide", "Ausblenden") : t("Show Russian", "Russisch anzeigen"), "ghost", `aria-pressed="${s.choiceHint}"`)}
    </div>`
    : ""
  return `<div class="answer-row"><h2 lang="${hide ? s.lang : "ru"}">${esc(hide ? p[s.lang] : p.ru)}</h2>${audio(hide)}</div>${hintRow}
  ${s.revealed ? `<div class="answer-row"><h3>${esc(p[s.lang])}</h3>${audio(true)}</div>` : ""}${context}`
}

function voiceControls() {
  const mic = btn(
    "mic",
    icon(s.live ? "MicOff" : "Mic") +
      (s.live || (s.take ? t("Try again", "Erneut sprechen") : t("Speak now", "Jetzt sprechen"))),
    s.revealed ? "outline" : "default",
    `aria-pressed="${!!s.live}" ${s.checking || s.grading ? "disabled" : ""}`,
  )
  const replay = s.take
    ? btn("take", icon("Headphones") + t("My voice", "Aufnahme"), "outline", s.checking ? "disabled" : "")
    : ""
  return `<div class="speak-actions">${mic}${replay}</div>
  ${s.live ? '<progress class="progress" id="level" max="1" value="0" aria-label="Microphone"></progress>' : ""}
  ${s.heard ? `<p id="heard" role="status">${esc(s.heard)}</p>` : s.input === "record" ? `<small>${t("Local recording · compare by ear", "Lokale Aufnahme · selbst vergleichen")}</small>` : ""}`
}

function typingField(prompt: string) {
  const keyLabels = { space: t("Space", "Leerzeichen"), erase: t("Backspace", "Löschen") }
  const key = (value: string, label = value, attrs = "") => btn("key-" + value, label, "outline", attrs)
  const show = t("Russian keyboard", "Russische Tastatur")
  return `<div class="questionnaire-field">
 <label class="sr-only" for="typed-answer">${prompt}</label>
 <div class="type-row">
 <input id="typed-answer" type="text" name="answer" class="input" placeholder="По-русски…" lang="ru" required pattern=".*\\S.*" maxlength="160" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="${s.keys ? "none" : "text"}">
 ${btn("keys", "АБВ", "secondary", `aria-label="${show}" title="${show}" aria-expanded="${s.keys}" aria-controls="cyrillic"`)}
 </div>
 <div id="cyrillic" role="group" aria-label="${show}" ${s.keys ? "" : "hidden"}>
  ${Array.from("йцукенгшщзхъфывапролджэячсмитьбюё-", (ch) => key(ch)).join("")}
  ${key("space", keyLabels.space)}${key("erase", "⌫", `aria-label="${keyLabels.erase}"`)}
 </div></div>`
}

function question(p: Phrase, list: Phrase[]) {
  const method = exerciseNow()
  const prompt = {
    choice: t("Choose the Russian translation", "Wähle die russische Übersetzung"),
    type: t("Type your answer in Russian", "Schreibe die Antwort auf Russisch"),
    speak: exampleFor(p, s.scope, lesson())
      ? t("Say the word or the whole sentence", "Sag das Wort oder den ganzen Satz")
      : t("Say it in Russian", "Sag es auf Russisch"),
    read: t("What does this mean?", "Was bedeutet das?"),
  }[method]
  let controls = ""
  if (method === "choice") {
    const answers = alternatives(p, list, phrases)
    controls = `<div class="questionnaire-choices" data-columns="2" lang="ru">${answers.map((a) => `<div class="choice-audio"><label class="questionnaire-choice"><input type="radio" name="answer" value="${esc(a.ru)}" required><span class="questionnaire-choice-label">${esc(a.ru)}</span></label>${ib("option-" + a.id, "Volume2", esc(t("Listen to ", "Anhören · ") + a.ru))}</div>`).join("")}</div>`
  } else if (method === "type") {
    controls = typingField(prompt)
  } else if (method === "speak") {
    controls = '<input type="hidden" name="answer" data-answer>'
  }
  return `<legend class="questionnaire-title">${prompt}</legend>${controls}`
}

function feedback() {
  if (!s.revealed) return ""
  if (s.checked === undefined)
    return s.skipped ? `<span>${t("Answer revealed", "Lösung angezeigt")}</span>` : ""
  const label = s.checked ? t("Correct", "Richtig") : t("Your answer", "Deine Antwort")
  return `<p class="result" data-correct="${s.checked}">${s.checked ? icon("CheckCircle2") : icon("X")}${label}${s.checked ? "" : ` · <bdi lang="ru">${esc(s.answer)}</bdi>`}</p>`
}

function grades(p: Phrase) {
  const ratings: Rating[] = ["again", "hard", "good", "easy"]
  const labels = [t("Again", "Nochmal"), t("Hard", "Schwer"), t("Good", "Gut"), t("Easy", "Leicht")]
  const suggested = s.skipped || s.checked === false ? "again" : "good"
  return ratings
    .map((r, i) => {
      const d = review(s.reviews.get(p.id), p.id, r, Date.now()).interval
      return `<button type="submit" class="btn" data-action="grade-${r}" data-rating="${r}" data-variant="${r === suggested ? "default" : "outline"}" ${s.grading || s.live || s.checking ? "disabled" : ""}><strong>${labels[i]}</strong><span>${duration(d)}</span></button>`
    })
    .join("")
}

type Trainer = HTMLFormElement & { api?: { setState(name: "review" | "default"): void } }
export const trainer = () => document.querySelector<Trainer>("#trainer")
const formId = () =>
  JSON.stringify([s.current?.id, s.mode, exerciseNow(), s.lang, s.scope, s.wordsOnly, s.lesson, s.attempt])
function questionnaire(p: Phrase, list: Phrase[]) {
  const method = exerciseNow()
  const quiz = method === "choice" || method === "type"
  const reveal = t("Show answer", "Lösung zeigen")
  return `<form id="trainer" class="questionnaire" aria-label="${t("Vocabulary review", "Vokabeltraining")}" data-persist="none" data-method="${method}" data-shortcuts="digits" data-identity="${esc(formId())}">
   <div id="flash" class="card-content" data-answered="${s.revealed}">
    ${pic(p, true)}
    <div id="cue">${cue(p)}</div>
    <fieldset class="questionnaire-step" data-step="recall" ${quiz ? "data-optional" : ""}>${question(p, list)}</fieldset>
    <fieldset class="questionnaire-step" data-step="rating" data-end hidden>
      <legend class="questionnaire-title sr-only">${t("Rate your recall", "Wie gut wusstest du es?")}</legend>
      <div id="feedback" role="status" tabindex="-1">${feedback()}</div>
    </fieldset>
    ${method === "speak" ? `<div id="spoken">${voiceControls()}</div>` : ""}
   </div>
   <div class="card-footer questionnaire-actions">
    <button class="btn" type="submit" data-questionnaire="next" data-action="${quiz ? "check" : "reveal"}" data-variant="${method === "speak" ? "outline" : "default"}">${quiz ? t("Check answer", "Antwort prüfen") : reveal}</button>
    ${quiz ? `<button class="btn" type="submit" data-questionnaire="skip" data-variant="outline" data-action="reveal">${reveal}</button>` : ""}
    <div id="ratings" data-questionnaire="submit" hidden>${grades(p)}</div>
   </div>
   <div class="questionnaire-complete" role="status">${t("Saving review…", "Speichere Bewertung…")}</div>
  </form>`
}
function vocab() {
  const list = all()
  if (s.all)
    return `${deckHeader(t("All cards", "Alle Karten"), String(list.length))}<div class="card-content" id="list"></div>`
  const head = deckHeader(t("Review", "Wiederholung"), due().length + t(" due", " fällig"))
  if (s.current) return head + questionnaire(s.current, list)
  const next = Math.min(...list.map((p) => s.reviews.get(p.id)?.due ?? Infinity))
  return `${head}<div id="flash" class="card-content">${icon("CheckCircle2")}<h2>${t("All caught up", "Alles geschafft")}</h2>
  ${Number.isFinite(next) ? `<p>${t("Next review", "Nächste Wiederholung")} · ${new Date(next).toLocaleString(s.lang)}</p>` : ""}
  </div><div class="card-footer">${btn("browse", t("Browse cards", "Alle Karten"), "secondary")}</div>`
}

// The questionnaire owns the fieldsets, focus, validation and its answer store.
// Update only the sibling regions during speech, audio playback and feedback.
function refreshTrainer(form: Trainer, p: Phrase) {
  if (s.revealed && form.dataset.stateName !== "review" && !s.grading) form.api?.setState("review")
  form.querySelector<HTMLElement>("#flash")!.dataset.answered = String(s.revealed)
  set("#cue", cue(p))
  if (exerciseNow() === "speak") set("#spoken", voiceControls())
  if (s.revealed) {
    set("#feedback", feedback())
    set("#ratings", grades(p))
  }
  const next = form.querySelector<HTMLButtonElement>('[data-questionnaire="next"]')!
  next.disabled = !!s.live || s.checking || s.grading
}
function modelSetup() {
  const title = t("Chat on this device", "Chat auf diesem Gerät")
  const loading = s.model === "loading"
  const label = s.modelError
    ? t("Try again", "Erneut versuchen")
    : s.modelCached
      ? t("Load cached model", "Modell aus dem Cache laden")
      : t("Load model · 149 MB", "Modell laden · 149 MB")
  const titleText = loading ? t("Loading model…", "Modell wird geladen…") : title
  return `<div id="intro" class="model-setup">
    ${icon("Cpu")}<h3>${titleText}</h3>
    <p>${t("LFM2.5-230M runs in your browser with WebGPU. The first download comes from Hugging Face. Your messages stay on this device.", "LFM2.5-230M läuft mit WebGPU in deinem Browser. Das Modell kommt von Hugging Face. Deine Nachrichten bleiben auf diesem Gerät.")}</p>
    ${
      loading
        ? `<div class="progress-field" role="status"><span id="load-status"></span><progress id="load-progress" class="progress" max="1" aria-labelledby="load-status"></progress></div>${btn("cancel-load", t("Cancel", "Abbrechen"), "outline")}`
        : (s.modelError ? `<p role="alert">${esc(s.modelError)}</p>` : "") +
          btn("load-model", icon("Download") + label, "default")
    }
    <small>${t("Voice and text · Russian is experimental. Check translations.", "Sprache und Text · Russisch ist experimentell. Prüfe Übersetzungen.")}</small>
    ${!loading && s.modelCached ? btn("clear-model", t("Remove download", "Download entfernen"), "ghost") : ""}
  </div>`
}

function exchange(m: Turn, i: number) {
  const translated = !m.hidden && m.translations?.[s.lang]
  const label = m.translating
    ? t("Translating…", "Übersetze…")
    : translated
      ? t("Hide translation", "Übersetzung ausblenden")
      : t("Translate", "Übersetzen")
  const translation =
    m.complete && s.local
      ? btn(
          "gloss-" + i,
          icon("Languages") + label,
          "ghost",
          `aria-expanded="${!!translated}" data-size="sm" ${m.translating || s.busy ? "disabled" : ""}`,
        )
      : ""
  const listen = (target: string, label: string) =>
    ib("listen-" + target + "-" + i, "Volume2", label, s.recording || s.busy ? "disabled" : "")
  const read = m.reply && !m.failed ? listen("reply", t("Read reply aloud", "Antwort vorlesen")) : ""
  const name = teachers[m.teacher][s.lang]
  const note = m.practice ? `<small>${t("Practice phrase", "Übungssatz")}</small>` : ""
  return `<div class="exchange" key="turn-${i}">
    <div class="message" data-align="end"><div class="message-content"><div class="bubble" data-align="end" data-variant="tinted"><p class="bubble-content" dir="auto" ${m.language ? `lang="${m.language}"` : ""}>${esc(m.user) || "…"}</p></div></div></div>
    <div class="message"><div class="message-content">
    <div class="message-header"><span class="message-name">${name}</span>${note}${read}</div>
    <div class="bubble" data-variant="secondary"><div class="bubble-content">
    <p lang="ru">${esc(m.reply) || (m.failed ? t("Reply stopped", "Antwort gestoppt") : "…")}</p>${translated ? `<p lang="${s.lang}">${esc(translated)}${listen("gloss", t("Read translation aloud", "Übersetzung vorlesen"))}</p>` : ""}
    </div></div>${translation}</div></div>
  </div>`
}
export function transcript(follow = true) {
  const log = document.getElementById("log")
  if (!log) return
  const ready = s.local ? s.model === "ready" : s.providers?.chatReady
  const html = s.messages.map(exchange).join("")
  const welcome = `<div id="intro">${icon("MessagesSquare")}<h3>${t("Talk to ", "Sprich mit ") + teachers[s.teacher][s.lang]}</h3>
 <p>${s.local ? t("Type in any language or speak Russian, English or German. I’ll reply in simple Russian.", "Schreib in deiner Sprache oder sprich Russisch, Englisch oder Deutsch. Ich antworte auf einfachem Russisch.") : ready ? t("Start in Russian, or pick a topic below.", "Beginne auf Russisch oder wähle ein Thema.") : t("Connect a chat provider in Settings or choose on-device chat.", "Wähle den lokalen Chat oder richte einen Anbieter in den Einstellungen ein.")}</p>
 ${ready ? btn("roleplay", icon("MessagesSquare") + t("Practice", "Üben") + " · " + lesson()[s.lang], "secondary") + ["Как прошёл твой день?", "Я хочу путешествовать."].map((x, i) => btn("topic-" + i, x, "outline")).join("") : btn("setup", icon("Settings2") + t("Connection settings", "Verbindungen"), "secondary")}</div>`
  set("#log", s.local && !ready ? modelSetup() : html || welcome)
  if (follow) log.scrollTop = log.scrollHeight
}
function chat() {
  const live = s.live || t("Mic off", "Mikro aus")
  const ready = s.local ? s.model === "ready" : s.providers?.chatReady
  const learn =
    s.messages.length && ready
      ? btn(
          "collect",
          icon("Layers") + (s.collecting ? t("Saving…", "Speichere…") : t("Words", "Wörter")),
          "outline",
          s.collecting ? "disabled" : trigger("collect"),
        )
      : ""
  const engine = `<select class="select" id="chat-engine" aria-label="${t("Chat model", "Chatmodell")}" ${s.collecting ? "disabled" : ""}>
    <option value="local" ${s.local ? "selected" : ""}>${t("On device", "Auf dem Gerät")}</option>
    <option value="api" ${!s.local ? "selected" : ""}>${t("API chat", "API-Chat")}</option></select>`
  const info = s.local
    ? ready
      ? (s.live ? badge(live) : "") + ib("unload-model", "Power", t("Unload model", "Modell entladen"))
      : badge("WebGPU")
    : badge(live)
  return `<div class="card-header chat-head">${engine}<div class="chat-tools">${learn}${info}</div></div>
  ${s.scenario ? `<div class="chat-role">${t("Your role", "Deine Rolle") + " · " + roles[s.scenario.speakers[1]][s.lang === "en" ? 0 : 1]}</div>` : ""}
  <div class="card-content" id="log" role="log" aria-live="polite"></div>${
    s.local && !ready
      ? ""
      : `<div class="card-footer">
 ${s.live ? '<progress class="progress" id="level" max="1" value="0" aria-label="Microphone"></progress>' : ""}
 <form class="flex gap-2 w-full" id="composer"><input class="input" type="text" autocomplete="off" maxlength="2000" id="message" aria-label="Message" placeholder="${t("Type a message…", "Nachricht schreiben…")}" ${ready ? "" : "disabled"}>${s.local && s.busy ? ib("stop", "Square", t("Stop reply", "Antwort stoppen"), "", "default") : `<button class="btn" type="submit" data-size="icon" aria-label="${t("Send", "Senden")}" ${ready ? "" : "disabled"}>${icon("Send")}</button>`}</form></div>`
  }`
}

export function panel() {
  const prior = trainer()
  if (prior && s.page === "vocab" && !s.all && s.current && prior.dataset.identity === formId()) {
    refreshTrainer(prior, s.current)
    return
  }
  prior?.remove()
  set("#panel", s.page === "lessons" ? lines() : s.page === "chat" ? chat() : vocab())
  if (s.page === "vocab") {
    df$("#scope").prop("value", s.scope)
    df$("#card-kind").prop("value", s.wordsOnly ? "words" : "all")
    if (s.all) filterCards()
    else {
      df$("#practice-mode").prop("value", s.mode)
      const form = trainer()
      if (form)
        queueMicrotask(() => {
          if (form.isConnected && s.current) refreshTrainer(form, s.current)
        })
    }
  }
  if (s.page === "chat") {
    df$("#chat-engine").prop("value", s.local ? "local" : "api")
    transcript()
  }
  if (s.page === "lessons") {
    df$("#translation").prop("checked", s.translations)
    const input = document.querySelector<HTMLInputElement>("#lesson-text")
    if (input && input.value !== s.dialogue.draft) input.value = s.dialogue.draft
  }
}
export function render() {
  document.body.dataset.page = s.page
  document.body.classList.toggle("expanded", s.expanded)
  nav()
  stage()
  panel()
}
