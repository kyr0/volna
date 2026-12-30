import { primeSilero } from "./silero-cache"
import { chromium } from "playwright-core"
import { strict as assert } from "node:assert"
import { resolve } from "node:path"

// Mirror a Pages project URL on a separate origin from the providers.
// Only serve the built directory. No Backplane server or injected state.
const failures: string[] = []
const calls: string[] = []
const pageServer = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(req) {
    const path = new URL(req.url).pathname
    if (!path.startsWith("/volna/") || path.includes("..")) {
      failures.push(path)
      return new Response(null, { status: 404 })
    }
    const file = Bun.file("dist/pages/" + (path.slice(7) || "index.html"))
    return new Response(file)
  },
})
const headers = {
  "Access-Control-Allow-Origin": pageServer.url.origin,
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}
const api = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(req) {
    const path = new URL(req.url).pathname
    if (req.method === "OPTIONS") return new Response(null, { headers })
    calls.push(path)
    if (req.headers.get("authorization") !== "Bearer " + path.slice(1) + "-test")
      failures.push("wrong credential " + path)
    if (path === "/asr") {
      const form = await req.formData()
      if (!(form.get("file") instanceof Blob)) failures.push("audio missing")
      return Response.json({ text: "Можно меню, пожалуйста!" }, { headers })
    }
    if (path === "/llm") {
      const delta = JSON.stringify({ choices: [{ delta: { content: "[happy]Привет! [curious]Как дела?" } }] })
      return new Response("data: " + delta + "\n\ndata: [DONE]\n\n", {
        headers: { ...headers, "content-type": "text/event-stream" },
      })
    }
    const wav = new Uint8Array(await Bun.file("test/fixtures/russian.wav").arrayBuffer())
    return new Response(wav.slice(100, 14500), { headers: { ...headers, "content-type": "audio/pcm" } })
  },
})
const mic = resolve("test/fixtures/russian.wav")
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    "--disable-webgl",
    "--disable-webgpu",
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    "--use-file-for-fake-audio-capture=" + mic,
  ],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  p.setDefaultTimeout(11000)
  p.on("pageerror", (err) => failures.push(err.message))
  p.on("response", (r) => {
    if (r.status() >= 400) failures.push(r.url())
  })
  p.on("websocket", (w) => failures.push(w.url()))
  const click = (action: string) =>
    p
      .locator('[data-action="' + action + '"]:visible')
      .first()
      .click()
  await p.goto(pageServer.url.origin + "/volna/")
  await primeSilero(p)
  await p.waitForSelector("#lesson-composer")
  await click("save-0")
  await p.waitForSelector('[data-action="save-0"][aria-pressed=true]')
  await p.reload()
  await p.waitForSelector('[data-action="save-0"][aria-pressed=true]')
  console.log("Review restored")
  await click("chat")
  assert.equal(await p.inputValue("#chat-engine"), "local")
  await click("load-model")
  await p.waitForSelector("#intro [role=alert]")
  assert.match(await p.innerText("#intro [role=alert]"), /WebGPU/)
  assert.equal(calls.length, 0)
  await click("lessons")
  await click("settings")
  assert.equal(await p.inputValue("#speech-input"), "device")
  assert.equal(await p.inputValue("#audio"), "device")
  await p.click("#voice-picker summary")
  await p.waitForSelector("#voice-ru")
  assert.equal(await p.locator("#voice-options option").count(), 19)
  await p.selectOption("#voice-en", "Iris")
  await p.selectOption("#speech-input", "ru")
  assert.equal(await p.evaluate(() => localStorage.getItem("volna:input")), "ru")
  await p.selectOption("#speech-input", "api")
  await p.selectOption("#audio", "auto")
  for (const service of ["LLM", "ASR", "TTS"]) {
    const field = p.locator("#provider-" + service + "_URL")
    const details = field.locator("xpath=ancestor::details")
    if (!(await field.isVisible())) await details.locator("summary").click()
    await field.fill(api.url.origin + "/" + service.toLowerCase())
    await p.fill("#provider-" + service + "_API_KEY", service.toLowerCase() + "-test")
  }
  await p.click("#save-providers")
  await p.waitForSelector("#lesson-composer")
  assert(!(await p.evaluate(() => JSON.stringify(localStorage).includes("llm-test"))))
  await click("mic")
  await p.waitForSelector('[data-action="take-0"]', { timeout: 45000 })
  assert.equal(await p.locator(".reply .bubble-content span").first().innerText(), "Можно меню, пожалуйста!")
  await p.waitForSelector('[data-action="line-2"]')
  await click("chat")
  await p.fill("#message", "Привет")
  await p.press("#message", "Enter")
  await p.waitForFunction(() => document.querySelector("#log")?.textContent?.includes("Как дела?"))
  await p.waitForSelector('[data-action="stop"]', { state: "detached" })
  await p.fill("#message", "private draft")
  await p.selectOption("#chat-engine", "local")
  await p.waitForSelector("[data-action=load-model]")
  assert(!(await p.innerText("#log")).includes("Как дела?"))
  await p.selectOption("#chat-engine", "api")
  assert((await p.innerText("#log")).includes("Как дела?"))
  assert.equal(await p.inputValue("#message"), "")
  assert(calls.includes("/asr") && calls.includes("/llm") && calls.includes("/tts"))
  await click("settings")
  await p.check("#remember-keys")
  await p.click("#save-providers")
  await p.waitForSelector("#lesson-composer")
  assert(await p.evaluate(() => JSON.stringify(localStorage).includes("llm-test")))
  await click("settings")
  await p.click("#forget-keys")
  await p.waitForSelector("#lesson-composer")
  assert(
    !(await p.evaluate(
      () =>
        JSON.stringify(localStorage).includes("llm-test") ||
        JSON.stringify(sessionStorage).includes("llm-test"),
    )),
  )
  assert.deepEqual(failures, [])
  console.log("Static Pages test passed", calls)
} finally {
  if (failures.length) console.error(failures)
  await browser.close()
  await api.stop(true)
  await pageServer.stop(true)
}
