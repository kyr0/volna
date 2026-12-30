import { lessons, roles, moods, type Native, type Lesson } from "../../../../src/learning/content.js"
import type { Providers, Message, Teacher, TranscriptionHandlers } from "./providers/index.js"
import { emotions } from "./emotion.js"
import { synthesis, type Output } from "./synthesis.js"

type Send = (id: number, packet: Output) => void
function prompt(lang: Native, teacher: Teacher, scenario?: Lesson) {
  const name = teacher === "maxim" ? "Maxim" : "Anya"
  const russianName = teacher === "maxim" ? "Максим" : "Аня"
  // Scenario IDs resolve to the server's own curriculum. Client text stays in the user role.
  const rehearsal = scenario
    ? [
        "Practice the selected everyday situation as a short A1 Russian role-play.",
        "You play " +
          (scenario.speakers[0] === "anya" ? name : roles[scenario.speakers[0]][0]) +
          ". The learner plays " +
          roles[scenario.speakers[1]][0] +
          ".",
        "Open with the first line when asked to start. Speak only your own turn, then wait. Adapt to the learner's reply. Use the script as an example. Prefer one simple sentence, up to seven words. Keep health scenarios to language practice without clinical advice.",
        "Scene " + scenario.ru + ". Useful expressions " + scenario.words.map((w) => w.ru).join(", ") + ".",
        ...scenario.lines.map(
          (l, i) =>
            (i % 2 ? "Learner" : "Tutor") +
            " [" +
            l.mood +
            "]" +
            (l.id === "hello-l0" ? l.ru.replace("Аня", russianName) : l.ru),
        ),
      ].join("\n")
    : ""

  return (
    "You are " +
    name +
    " (" +
    russianName +
    "), the current Russian conversation tutor. Earlier assistant messages may be from another tutor. Be encouraging. Discuss any topic the learner chooses. Use A1-A2 Russian unless they ask for more. Reply naturally in one to three short sentences. Gently model corrections without derailing the conversation. Explain in " +
    (lang === "en" ? "English" : "German") +
    " if asked. Prefix EACH sentence with exactly one expression inferred from your reply and the current topic, e.g. [happy]Привет! [curious]Как дела? Choose only " +
    moods.join(", ") +
    ". Plain spoken text only. No markdown, stage directions, transliteration or other tags.\n" +
    rehearsal
  )
}
function safe(error: unknown) {
  return error instanceof Error &&
    /^(?:TTS |LLM |ASR |Invalid |No speech|Empty reply|Too many )/.test(error.message)
    ? error.message
    : "Voice service unavailable. Check your provider settings."
}

export function session(providers: Providers, send: Send) {
  const history: Message[] = []
  let current = 0
  let cancel = new AbortController()
  let asr: ReturnType<Providers["asr"]> | undefined
  let browserASR: Pick<TranscriptionHandlers, "partial" | "final"> | undefined
  function stop() {
    browserASR = undefined
    cancel.abort()
    asr = undefined
  }
  function fail(e: unknown) {
    if (!cancel.signal.aborted) send(current, { type: "error", text: safe(e) })
    stop()
  }
  function command(raw: string) {
    const msg = JSON.parse(raw)
    if (msg.type === "reset") {
      stop()
      history.length = 0
      return
    }
    if (!Number.isSafeInteger(msg.id) || msg.id < 1 || msg.id > 0xffffffff) throw new TypeError("Invalid id.")
    if (msg.type === "cancel") {
      if (current === msg.id) stop()
      return
    }
    if (msg.type === "transcript") {
      // A late worker update must never cancel or append to a newer turn.
      if (msg.id !== current || !browserASR) return
      if (
        typeof msg.text !== "string" ||
        msg.text.length > 2000 ||
        typeof msg.final !== "boolean" ||
        !["ru", "en", "de"].includes(msg.language)
      )
        throw new TypeError("Invalid transcript.")
      if (msg.final) {
        const { final } = browserASR
        browserASR = undefined
        final(msg.text)
      } else browserASR.partial(msg.text)
      return
    }
    if (msg.type === "end") {
      if (current === msg.id) {
        asr?.end()
        asr = undefined
      }
      return
    }
    if (!["start", "chat", "speak"].includes(msg.type) || msg.id <= current)
      throw new TypeError("Invalid turn.")
    stop()
    const id = (current = msg.id)
    cancel = new AbortController()
    const signal = cancel.signal
    const teacher: Teacher = msg.teacher === "maxim" ? "maxim" : "anya"
    const lang: Native = msg.lang === "de" ? "de" : "en"
    const emit = (out: Output) => {
      if (!signal.aborted) send(id, out)
    }
    if (msg.type === "speak") {
      if (typeof msg.text !== "string" || !msg.text.trim() || msg.text.length > 600)
        throw new Error("Invalid speech.")
      if (!providers.status.ttsReady) throw new Error("TTS is not configured.")
      emit({ type: "mood", mood: moods.includes(msg.mood) ? msg.mood : "neutral" })
      void (async () => {
        for await (const part of providers.tts(msg.text, msg.lang === "ru" ? "ru" : lang, signal, teacher))
          emit(part)
        emit({ type: "done" })
      })().catch((e) => {
        if (!signal.aborted) fail(e)
      })
      return
    }
    if (msg.type === "start" && msg.practice === true) {
      asr = providers.asr(
        {
          partial: (text) => emit({ type: "partial", text }),
          final(text) {
            emit({ type: "final", text })
            emit({ type: "done" })
          },
          error(e) {
            if (!signal.aborted) fail(e)
          },
        },
        signal,
      )
      return
    }
    if (!providers.status.chatReady) throw new Error("LLM is not configured.")
    const scenario = msg.scene === undefined ? undefined : lessons.find((l) => l.id === msg.scene)
    if (msg.scene !== undefined && !scenario) throw new TypeError("Invalid lesson.")
    let candidate: ReturnType<typeof propose> | undefined, timer: ReturnType<typeof setTimeout> | undefined
    let latest = "",
      next = 0
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        candidate?.abort()
      },
      { once: true },
    )
    function propose(text: string, committed: boolean) {
      const work = new AbortController(),
        aborted = work.signal
      let answer = "",
        completed = false
      const pending: Output[] = []
      const user: Message = { role: "user", content: text }
      const receive = (part: Output) => {
        if (aborted.aborted || signal.aborted) return
        if (committed) emit(part)
        else pending.push(part)
      }
      function remember() {
        history.push(user, { role: "assistant", content: answer.trim() })
        if (history.length > 20) history.splice(0, 2)
      }
      const audio =
        msg.browserTTS === true || !providers.status.ttsReady
          ? undefined
          : synthesis(providers, lang, aborted, receive, teacher)
      const parse = emotions(
        (m) => (audio ? audio.tone(m) : receive({ type: "mood", mood: m })),
        (part) => {
          answer += part
          receive({ type: "delta", text: part })
          audio?.write(part)
        },
      )
      void (async () => {
        try {
          const messages: Message[] = [
            { role: "system", content: prompt(lang, teacher, scenario) },
            ...history,
            user,
          ]
          for await (const part of providers.chat(messages, aborted)) {
            if (aborted.aborted) return
            parse.push(part)
          }
          parse.finish()
          if (!answer.trim()) throw new Error("Empty reply.")
          if (audio) await audio.end()
          if (aborted.aborted) return
          completed = true
          if (committed) remember()
          receive({ type: "done" })
        } catch (error) {
          receive({ type: "error", text: safe(error) })
          work.abort()
        }
      })()
      return {
        text,
        abort() {
          work.abort()
          pending.length = 0
        },
        commit() {
          committed = true
          for (const part of pending) emit(part)
          pending.length = 0
          if (completed) remember()
        },
      }
    }
    function finalize(text: string) {
      if (signal.aborted) return
      clearTimeout(timer)
      text = text.trim()
      if (!text) return fail(new Error("No speech recognized. Please try again."))
      emit({ type: "final", text })
      if (candidate?.text === text) candidate.commit()
      else {
        candidate?.abort()
        candidate = propose(text, true)
      }
    }
    if (msg.type === "chat") {
      if (typeof msg.text !== "string" || msg.text.length > 2000) throw new TypeError("Invalid chat text.")
      finalize(msg.text)
      return
    }
    function speculate() {
      timer = undefined
      if (!latest || signal.aborted) return
      next = performance.now() + 360
      candidate = propose(latest, false)
    }
    function partial(text: string) {
      if (signal.aborted || latest === text.trim()) return
      latest = text.trim()
      emit({ type: "partial", text: latest })
      candidate?.abort()
      candidate = undefined
      if (!timer) {
        const ms = next - performance.now()
        if (ms <= 0) speculate()
        else timer = setTimeout(speculate, ms)
      }
    }
    if (msg.browserASR === true) {
      browserASR = { partial, final: finalize }
      return
    }
    if (!providers.status.asrReady) throw new Error("ASR is not configured.")
    asr = providers.asr(
      {
        partial,
        final: finalize,
        error(e) {
          if (!signal.aborted) fail(e)
        },
      },
      signal,
      msg.multilingual === true,
    )
  }
  return {
    stop,
    receive(packet: string | Uint8Array) {
      try {
        if (typeof packet === "string") command(packet)
        else asr?.write(packet)
      } catch (e) {
        fail(e)
      }
    },
  }
}
