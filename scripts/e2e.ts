import { primeSilero } from "./silero-cache"
import { lessons, words, spokenWords, picture, cardsFor } from "../src/learning/content"
import { chromium, type Browser } from "playwright-core"
import { mkdtemp, rm, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve, join } from "node:path"
import { strict as assert } from "node:assert"
import { createServer } from "node:net"

const work = await mkdtemp(join(tmpdir(), "volna-e2e-"))

await mkdir("output", { recursive: true })
const mic = resolve("test/fixtures/russian.wav")
const wav = Buffer.from(await Bun.file(mic).arrayBuffer())
const offset = wav.indexOf("data") + 8
const pcm = Buffer.alloc(Math.floor((wav.length - offset) / 4) * 2)
for (let i = 0; i < pcm.length; i += 2) pcm.writeInt16LE(wav.readInt16LE(offset + i * 2), i)
let turns = 0
const prompts: string[] = []
let utterances = 0
let transcribed = 0
let recognition = "Можно меню"
const dictionaryRequests: string[][] = []
const api = Bun.serve<{ path: string; started: boolean }>({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(req, server) {
    const path = new URL(req.url).pathname
    if (path === "/chat") {
      const reqBody = (await req.json()) as { messages: { content: string }[] }
      if (reqBody.messages[0].content.startsWith("You are a Russian dictionary")) {
        dictionaryRequests.push(JSON.parse(reqBody.messages[1].content).words)
        const content = JSON.stringify([{ ru: "борщ", en: "beet soup", de: "Rote-Bete-Suppe", emoji: "🍲" }])
        const delta = JSON.stringify({ choices: [{ delta: { content } }] })
        return new Response("data: " + delta + "\n\ndata: [DONE]\n\n", {
          headers: { "Content-Type": "text/event-stream" },
        })
      }
      prompts.push(reqBody.messages[0].content)
      turns++
      const delta = JSON.stringify({ choices: [{ delta: { content: "[happy]Привет! [curious]Как дела?" } }] })
      return new Response("data: " + delta + "\n\ndata: [DONE]\n\n", {
        headers: { "Content-Type": "text/event-stream" },
      })
    }
    if (server.upgrade(req, { data: { path, started: false } })) return
    return new Response("WebSocket required", { status: 426 })
  },
  websocket: {
    message(ws, data) {
      if (ws.data.path === "/asr") {
        if (typeof data !== "string" && !ws.data.started) {
          ws.data.started = true
          ws.send(JSON.stringify({ type: "partial", text: recognition }))
        } else if (typeof data === "string" && JSON.parse(data).type === "end") {
          transcribed++
          ws.send(JSON.stringify({ type: "final", text: recognition }))
        }
      } else if (typeof data === "string") {
        const part = JSON.parse(data)
        if (part.type === "text" && !ws.data.started) {
          ws.data.started = true
          utterances++
          for (let i = 0; i < pcm.length; i += 4096) ws.sendBinary(pcm.subarray(i, i + 4096))
        }
        if (part.type === "end") ws.send(JSON.stringify({ type: "done" }))
      }
    },
  },
})
const reservation = createServer()
await new Promise<void>((ok) => reservation.listen(0, "127.0.0.1", ok))
const addr = reservation.address()
assert(addr && typeof addr !== "string")
const port = String(addr.port)
await new Promise<void>((ok) => reservation.close(() => ok()))
const base = "http://127.0.0.1:" + port
const loop = "127.0.0.1:" + api.port
const child = Bun.spawn([process.execPath, "--no-install", resolve("dist/server.js")], {
  cwd: work,
  env: {
    PORT: port,
    VOLNA_DATA: join(work, "data"),
    ASR_DRIVER: "ws",
    TTS_DRIVER: "ws",
    ASR_URL: "ws://" + loop + "/asr",
    TTS_URL: "ws://" + loop + "/tts",
    LLM_URL: "http://" + loop + "/chat",
  },
  stderr: "inherit",
})
let browser: Browser | undefined
const faults: string[] = []
try {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (
      await fetch(base + "/api/state")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break
    await Bun.sleep(100)
  }
  assert.equal(
    (await fetch(base + "/api/reviews", { method: "POST", headers: { origin: "http://outside.invalid" } }))
      .status,
    403,
  )
  assert.equal((await fetch(base + "/.env")).status, 400)
  // Check GPU rendering and model replacement in isolation from the audio/ASR suite.
  const graphics = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  })
  try {
    const view = await graphics.newPage({ viewport: { width: 360, height: 720 } })
    view.on("pageerror", (err) => faults.push(err.message))
    await view.goto(base)
    await view.waitForSelector("#avatar[data-teacher=anya] canvas", { timeout: 45000 })
    await view.locator('[data-action="settings"]').click()
    assert.equal(await view.inputValue("#speech-input"), "device")
    assert.equal(await view.inputValue("#audio"), "device")
    await view.selectOption("#audio", "local")
    await view.keyboard.press("Escape")
    await view.selectOption("#teacher", "maxim")
    await view.waitForSelector("#avatar[data-teacher=maxim] canvas", { timeout: 45000 })
    await view.locator('[data-action="line-0"]').click()
    await view.waitForSelector('[data-icon="Pause"]')
    await view.waitForSelector('[data-icon="Play"]', { timeout: 30000 })
    assert.equal(await view.locator("#avatar canvas").count(), 1)
    console.log("Both 3D teachers rendered and spoken playback completed")
  } finally {
    await graphics.close()
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--disable-webgl",
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--use-file-for-fake-audio-capture=" + mic,
    ],
  })
  const page = await browser.newPage({ viewport: { width: 920, height: 730 } })
  page.setDefaultTimeout(30000)
  page.on("pageerror", (err) => faults.push(err.message))
  page.on("console", (msg) => {
    if (msg.type() === "error") faults.push(msg.text().slice(0, 200))
  })
  const assets: string[] = []
  page.on("response", (r) => {
    if (r.status() >= 400) faults.push(r.url())
    assets.push(r.url())
  })
  const button = (name: string) => page.locator('[data-action="' + name + '"]').first()
  const click = async (name: string) => {
    console.log(new Date().toISOString(), "INFO click", name)
    await button(name).click()
  }
  const noOverflow = async () =>
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.goto(base)
  await primeSilero(page)
  await page.waitForSelector("#avatar img", { timeout: 45000 })
  await noOverflow()
  assert.equal(await page.locator("#lesson-session .session-content .line").count(), 2)
  assert.equal(await page.locator("#lesson-ru").innerText(), "В кафе")
  assert.equal(await page.locator("#rows [data-align=end].message").count(), 1)
  assert.equal(await page.locator("#rows [data-action=line-2]").count(), 0)
  await page.locator("#translation").uncheck()
  assert.equal(await page.locator(".line .phrasing span").count(), 0)
  await page.locator("#translation").check()
  await click("settings")
  await page.selectOption("#speech-input", "api")
  await page.locator("#audio").selectOption("local")
  await page.locator("#silence").selectOption("25")
  await page.keyboard.press("Escape")
  await page.evaluate(() => {
    const play = document.querySelector<HTMLButtonElement>('[data-action="play"]')!
    play.click()
    const pause = document.querySelector<SVGGraphicsElement>('[data-icon="Pause"]')
    if (!pause?.getBBox().width) throw new Error("Missing SVG after changing the player state")
  })
  await page.waitForFunction(() =>
    performance.getEntriesByType("resource").some((r) => r.name.endsWith("cafe-l0-ru.mp3")),
  )
  await click("line-1")
  await click("mute")
  await click("mute")
  await click("language")
  await click("de")
  assert.equal(await page.locator("html").getAttribute("lang"), "de")
  await click("translate")
  await page.waitForFunction(() =>
    performance.getEntriesByType("resource").some((r) => r.name.endsWith("cafe-l1-de.mp3")),
  )
  await click("choose")
  await click("choose-1")
  assert.equal(await page.locator("#lesson-ru").innerText(), "Знакомство")
  await click("choose")
  await page.waitForSelector('[data-action="choose-1"] [data-icon="Check"]')
  await page.keyboard.press("Escape")
  await click("save-0")
  await page.waitForSelector('[data-action="save-0"][aria-pressed=true]')
  await click("vocab")
  await page.locator("#practice-mode").selectOption("read")
  await click("reveal")
  assert.equal(await page.locator("#flash h3").innerText(), "Hallo, ich bin Anja!")
  await click("grade-good")
  await page.waitForSelector("#flash h3", { state: "detached" })
  await click("browse")
  assert.equal(await page.locator("#list button").count(), words.length + 1)
  await page.locator("#scope").selectOption("health")
  assert.equal(await page.locator("#list button").count(), cardsFor("health", lessons[1], new Map()).length)
  await page.locator("#word-search").fill("голова")
  assert.equal(await page.locator("#list button").count(), 2)
  await page.locator("#scope").selectOption("lesson")
  const localSize = cardsFor("lesson", lessons[1], new Map()).length
  assert.equal(await page.locator("#list button").count(), localSize + 1)
  await click("browse")
  assert((await page.locator("#panel .badge").innerText()).startsWith(localSize + " "))
  await click("lessons")
  await page.waitForSelector('body[data-page="lessons"]')
  assert.equal(await page.locator("dialog[open]").count(), 0)
  recognition = "Очень приятно!"
  await click("mic")
  await page.waitForSelector('[data-action="take-0"]', { timeout: 45000 })
  assert.equal(await page.locator(".reply .bubble-content span").first().innerText(), "Очень приятно!")
  assert.equal(await page.locator("#rows [data-action=line-2]").count(), 1)
  assert.equal(await page.locator("#rows [data-action=line-4]").count(), 0)
  assert(!assets.some((r) => r.endsWith("/silero_vad.onnx")))
  assert(assets.some((r) => r.endsWith("/ort-wasm-simd-threaded.wasm")))
  await click("take-0")
  await click("settings")
  await page.selectOption("#audio", "auto")
  await page.keyboard.press("Escape")
  await click("chat")
  await page.locator("#message").fill("<b>Привет</b>")
  await page.locator("#message").press("Enter")
  await page.waitForSelector("#log .exchange")
  await page.waitForFunction(() => document.querySelector("#log")!.textContent!.includes("Как дела?"))
  assert.equal(await page.locator("#log b").count(), 0)
  assert(!(await page.locator("#log").innerText()).includes("[happy]"))
  await click("mic")
  await page.waitForFunction(
    (recognition) =>
      document.querySelectorAll(".exchange").length >= 2 &&
      document.querySelector('.exchange:last-child .message[data-align="end"] p[lang=ru]')?.textContent ===
        recognition &&
      document
        .querySelector(".exchange:last-child .message:last-child p[lang=ru]")
        ?.textContent?.includes("Как дела?"),
    recognition,
    { timeout: 35000 },
  )
  await click("mic")
  await click("reset")
  assert.equal(await page.locator(".exchange").count(), 0)
  assert(transcribed >= 2 && turns >= 2 && utterances >= 2)
  await page.setViewportSize({ width: 390, height: 844 })
  await click("lessons")
  await noOverflow()
  await page.waitForSelector("#avatar img", { timeout: 45000 })
  await page.reload()
  await page.waitForSelector('[data-action="save-0"][aria-pressed=true]')
  assert.equal(await page.locator("#silence").inputValue(), "25")
  const state = (await (await fetch(base + "/api/state")).json()) as {
    reviews: { id: string; reps: number }[]
  }
  assert.equal(state.reviews[0]?.reps, 1)
  await click("choose")
  await page.locator("#topic").selectOption("leisure")
  await page.locator("#lesson-search").fill("Klavier")
  assert.equal(await page.locator("#choices button:visible").count(), 1)
  await page.locator("#choices button:visible").click()
  assert((await page.locator("h1").innerText()).includes("Klavier"))
  assert.equal(await page.locator(".line .speaker").nth(1).innerText(), "Mama")
  await noOverflow()
  await click("study")
  assert.equal(await page.locator("#scope").inputValue(), "lesson")
  assert.equal(await page.locator("#flash h2").innerText(), "на пианино")
  await click("settings")
  await page.selectOption("#audio", "local")
  await page.keyboard.press("Escape")
  await click("listen-free-piano-w0")
  await page.waitForFunction(() =>
    performance.getEntriesByType("resource").some((r) => r.name.endsWith("free-piano-w0-ru.mp3")),
  )
  await click("settings")
  await page.selectOption("#audio", "auto")
  await page.keyboard.press("Escape")
  await click("chat")
  await click("roleplay")
  await page.waitForFunction(() => document.querySelector("#log")!.textContent!.includes("Как дела?"))
  assert(prompts.at(-1)?.includes("Мам, сыграем вместе на пианино?"))
  assert(prompts.at(-1)?.includes("The learner plays Mom."))
  assert(!prompts[0].includes("Practice the selected"))
  await click("reset")
  // The player must also drain its emotion queue without a WebGL renderer.
  await page.close()
  await browser.close()
  const still = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--disable-webgl",
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--use-file-for-fake-audio-capture=" + mic,
    ],
  })
  try {
    const fallback = await still.newPage()
    fallback.on("pageerror", (err) => faults.push(err.message))
    await fallback.goto(base)
    await primeSilero(fallback)
    await fallback.waitForSelector("#avatar img")
    await fallback.locator('[data-action="settings"]').click()
    await fallback.selectOption("#speech-input", "api")
    await fallback.selectOption("#audio", "auto")
    await fallback.keyboard.press("Escape")
    await fallback.locator('[data-action="line-0"]').click()
    await fallback.waitForSelector('[data-icon="Pause"]')
    await fallback.waitForSelector('[data-icon="Play"]', { timeout: 10000 })
    const write = async (text: string) => {
      await fallback.fill("#lesson-text", text)
      await fallback.press("#lesson-text", "Enter")
    }
    await write("<b>нет</b>")
    assert.equal(await fallback.locator(".reply b").count(), 0)
    assert.equal(await fallback.locator(".reply .bubble-content span").first().innerText(), "<b>нет</b>")
    await write("Можно меню пожалуйста")
    assert.equal(await fallback.locator(".reply").count(), 2)
    assert.equal(await fallback.locator("#rows [data-action=line-3]").count(), 1)
    await write("мне капучино, пожалуйста")
    await write("здесь спасибо")
    await fallback.waitForSelector(".lesson-done")
    assert.equal(await fallback.locator("#lesson-composer").count(), 0)
    await fallback.locator('[data-action="restart-lesson"]').click()
    await fallback.selectOption("#teacher", "maxim")
    await fallback.waitForSelector("#avatar img[src$='male.webp']")
    await fallback.locator('[data-action="line-0"]').click()
    await fallback.waitForSelector('[data-icon="Play"]')
    await fallback.selectOption("#teacher", "anya")
    await fallback.locator('[data-action="chat"]').click()
    await fallback.waitForSelector("#message")
    assert.equal(await fallback.locator("#avatar canvas").count(), 0)
    const practice = async (action: string) => {
      await fallback
        .locator('[data-action="' + action + '"]:visible')
        .first()
        .click()
    }
    await practice("lessons")
    await practice("scene")
    await fallback.locator("#scene img").evaluate((e) => (e as HTMLImageElement).decode())
    await fallback.locator('#scene [data-action="study-words"]').click()
    const mode = fallback.locator("#practice-mode")
    const form = fallback.locator("#trainer")
    assert.equal(await mode.inputValue(), "mixed")
    await fallback.locator("#card-kind").selectOption("all")
    await fallback.waitForSelector("#trainer[data-init][data-method=choice]")
    assert.equal(await form.getAttribute("data-state-name"), "default")
    assert.equal(await form.locator(".questionnaire-choice").count(), 4)
    assert.equal(await fallback.locator("#russian").innerText(), "good morning")
    const options = await form.locator(".questionnaire-choice-label").allTextContents()
    assert.equal(new Set(options).size, 4)
    assert(options.includes("доброе утро"))
    assert.equal(await form.locator(".russian-hint h3").innerText(), "доброе утро")
    assert.equal(await form.locator(".choice-audio button").count(), 4)
    for (const button of await form.locator(".choice-audio button").all()) await button.click()
    assert.equal(await form.locator("input:checked").count(), 0)
    await form.locator(".russian-hint button").first().click()
    await practice("toggle-hint")
    assert.equal(await form.locator(".russian-hint h3").count(), 0)
    await practice("toggle-hint")
    assert.deepEqual(await form.locator(".questionnaire-choice-label").allTextContents(), options)
    await practice("check")
    await form.locator(".questionnaire-error").waitFor({ state: "visible" })
    await form.locator("input[type=radio]").first().focus()
    await fallback.keyboard.press(String(options.indexOf("доброе утро") + 1))
    await practice("check")
    await fallback.waitForSelector('#trainer[data-state-name="review"] [data-correct="true"]')
    assert.equal(await fallback.locator("#flash h2").innerText(), "доброе утро")
    assert.equal(await fallback.evaluate(() => localStorage.getItem("mixedCursor")), null)
    await practice("grade-good")
    await fallback.waitForSelector("#trainer[data-method=type] #typed-answer")
    assert.equal(await fallback.locator("#russian").innerText(), "may I")
    await fallback.locator("#typed-answer").fill("   ")
    await fallback.locator("#typed-answer").press("Enter")
    await form.locator(".questionnaire-error").waitFor({ state: "visible" })
    await fallback.locator("#typed-answer").fill("")
    await practice("keys")
    await practice("key-ё")
    await practice("key-space")
    await practice("key-erase")
    assert.equal(await fallback.locator("#typed-answer").inputValue(), "ё")
    await practice("keys")
    await fallback.locator("#typed-answer").fill("МОЖНО!")
    await practice("translate")
    assert.equal(await fallback.locator("#typed-answer").inputValue(), "МОЖНО!")
    await fallback.locator("#typed-answer").press("Enter")
    await fallback.waitForSelector('[data-correct="true"]')
    await practice("grade-good")
    await fallback.waitForSelector("#trainer[data-method=speak]")
    recognition = "Меню."
    await practice("mic")
    await fallback.waitForFunction(() => document.querySelector("#heard")?.textContent?.startsWith("✓ "))
    assert.equal(await fallback.locator("#flash h2").innerText(), "меню")
    await practice("grade-good")
    await fallback.waitForSelector("#trainer[data-method=choice]")
    assert.equal(await fallback.evaluate(() => localStorage.getItem("mixedCursor")), "0")
    await fallback.setViewportSize({ width: 390, height: 844 })
    await form.locator("input[type=radio]").first().waitFor({ state: "attached" })
    await form.locator('input[type=radio]:not([value="пожалуйста"])').first().check()
    await practice("check")
    await fallback.waitForSelector('[data-correct="false"]')
    assert.equal(await fallback.locator("#flash h2").innerText(), "пожалуйста")
    assert.equal(await form.locator("[data-rating=again]").getAttribute("data-variant"), "default")
    await mode.selectOption("type")
    await fallback.locator("#typed-answer").fill("<b>ответ</b>")
    await practice("check")
    await fallback.waitForSelector('[data-correct="false"]')
    assert.equal(await form.locator("#feedback b").count(), 0)
    await mode.selectOption("choice")
    await practice("reveal")
    await form.locator("#feedback").waitFor({ state: "visible" })
    assert.equal(await form.locator("#feedback").innerText(), "Answer revealed")
    assert.equal(await fallback.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await fallback.setViewportSize({ width: 920, height: 730 })
    await fallback.locator("#card-kind").selectOption("words")
    await mode.selectOption("speak")

    const first = spokenWords(lessons[0])[0]
    assert.equal(first.ru, "доброе")
    assert.equal(await fallback.locator("#flash h2").innerText(), first.en)
    assert.equal(await fallback.locator("#russian").innerText(), first.en)
    assert.equal(await fallback.locator(".cloze").innerText(), "___ утро!")
    assert.equal(await fallback.locator("#flash img").getAttribute("src"), picture(first).slice(1))
    await fallback.locator("#flash img").evaluate((e) => (e as HTMLImageElement).decode())
    const before = { turns, utterances, transcribed }
    recognition = "Доброе!"
    await practice("mic")
    await fallback.waitForFunction(() => document.querySelector("#heard")?.textContent?.startsWith("✓ "))
    await fallback.waitForSelector("#flash h3")
    await fallback.waitForSelector('[data-icon="Pause"]')
    assert.equal(await fallback.locator("#flash h2").innerText(), first.ru)
    assert.equal(await fallback.locator("#russian").innerText(), first.ru)
    assert.equal(turns, before.turns)
    assert.equal(utterances, before.utterances + 1)
    assert.equal(transcribed, before.transcribed + 1)
    await practice("take")
    await practice("context")
    assert.equal((await form.locator('[data-action="context-native"]').innerText()).trim(), "Good morning!")
    await practice("context-native")
    await practice("grade-good")
    await fallback.waitForSelector('[data-action="reveal"]')
    assert.equal(await fallback.locator("#flash h2").innerText(), "morning")
    assert.equal(await fallback.locator('[data-action="take"]').count(), 0)
    await practice("mic")
    await fallback.waitForFunction(() =>
      document.querySelector("#heard")?.textContent?.startsWith("Heard · "),
    )
    await fallback.waitForSelector("#flash h3")
    assert.equal(await fallback.locator("#flash h2").innerText(), "утро")
    assert.equal(turns, before.turns)
    await mode.selectOption("read")
    const updated = (await (await fetch(base + "/api/state")).json()) as {
      reviews: { id: string; reps: number }[]
    }
    assert.equal(updated.reviews.find((p) => p.id === first.id)?.reps, 1)
    assert(!updated.reviews.some((p) => p.id === spokenWords(lessons[0])[1].id))
    await practice("chat")
    await fallback.locator("#message").fill("Борщ, борщ!")
    await fallback.locator("#message").press("Enter")
    await fallback.waitForFunction(() => document.querySelector("#log")?.textContent?.includes("Как дела?"))
    await fallback.waitForSelector('[data-action="stop"]', { state: "detached" })
    assert.equal(dictionaryRequests.length, 0)
    await practice("collect")
    await fallback.waitForSelector("#collect[open]")
    assert.equal(await fallback.locator(".new-words").innerText(), "борщ")
    await practice("collect-now")
    await fallback.waitForSelector("#flash h2")
    assert.equal(await fallback.locator("#scope").inputValue(), "chat")
    assert.deepEqual(dictionaryRequests, [["борщ"]])
    assert.equal(await fallback.locator("#flash h2").innerText(), "борщ")
    await fallback.locator("#flash img").evaluate((e) => (e as HTMLImageElement).decode())
    await practice("reveal")
    assert.equal(await fallback.locator("#flash h3").innerText(), "beet soup")
    await practice("grade-good")
    await fallback.waitForSelector('[data-action="reveal"]')
    await practice("browse")
    assert.equal(await fallback.locator("#list button").count(), 4)
    await fallback.reload()
    await practice("vocab")
    await fallback.locator("#scope").selectOption("custom")
    await practice("browse")
    assert.equal(await fallback.locator("#list button strong").innerText(), "борщ")
  } finally {
    await still.close()
  }
  assert.deepEqual(faults, [])
  await Bun.write(
    "output/browser.json",
    JSON.stringify(
      {
        browser: browser.version(),
        turns,
        utterances,
        transcribed,
        dictionaryBatches: dictionaryRequests.length,
        practice: ["choice", "type", "speak", "read", "mixed"],
        teachers: ["anya", "maxim"],
        screenWidths: [920, 390],
        errors: faults,
      },
      null,
      2,
    ),
  )
  console.log(new Date().toISOString(), "INFO browser checks passed")
} finally {
  await browser?.close()
  if (faults.length) console.error(faults)
  child.kill()
  await child.exited
  await api.stop(true)
  await rm(work, { recursive: true, force: true })
}
