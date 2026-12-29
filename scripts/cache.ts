import { clip as fileName } from "../src/learning/dialogue"
/** Optional, offline TTS renderer for the built-in curriculum. No model is shipped to the browser. */
import { mkdir, readdir, mkdtemp, rename, rm } from "node:fs/promises"
import { join, resolve } from "node:path"
import { parseArgs } from "node:util"
import { phrases, type Phrase } from "../src/learning/content"
import { stressRussian } from "./stress"

const voices = { ru: "ru_RU-irina-medium", en: "en_US-lessac-medium", de: "de_DE-kerstin-medium" }
type Language = keyof typeof voices
const batchSize = 30
const output = "public/voice"
const help = `Usage: bun scripts/cache.ts [model-directory] [options]

Render the curriculum to public/voice with Piper and ffmpeg.
The model directory defaults to the current directory and must contain
the selected .onnx voices and matching .onnx.json files.

  --missing       Only render missing or empty MP3 files
  --lang ru,en,de Select languages (default: all)
  --id ID,ID      Select card or dialogue line IDs (default: all)
  --dry-run       Show counts without writing files or requiring voice models
  -h, --help      Show this help

Repeat --lang or --id to combine selections. Examples:
  bun scripts/cache.ts /path/to/models --missing
  bun scripts/cache.ts /path/to/models --lang ru,de --id cafe-w0,cafe-l1`

const clip = (item: Phrase, lang: Language) => join(output, fileName(item, lang))

async function render(model: string, lang: Language, batch: Phrase[]) {
  const temp = await mkdtemp("tmp/speech-")
  try {
    const lines = batch.map((item) => (lang === "ru" ? stressRussian(item.ru) : item[lang])).join("\n") + "\n"
    const p = Bun.spawn(
      ["piper", "-m", model, "--length-scale", "1.05", "--output-dir-naming", "timestamp", "-d", temp],
      { stdin: new Blob([lines]), stderr: "pipe" },
    )
    const log = await new Response(p.stderr).text()
    if (await p.exited)
      throw new Error("Piper failed on " + lang + " at " + batch[0].id + "\n" + log.slice(-600))
    // Compare decimal timestamps as strings. Nanoseconds can exceed Number.MAX_SAFE_INTEGER.
    const files = (await readdir(temp))
      .filter((name) => /^\d+\.wav$/.test(name))
      .sort((a, b) => a.length - b.length || a.localeCompare(b))
    if (files.length !== batch.length)
      throw new Error(`Piper produced ${files.length} WAV files for ${batch.length} phrases in ${lang}`)
    for (const [i, name] of files.entries()) {
      const path = clip(batch[i], lang)
      const pending = join(temp, "encoded.mp3")
      const ff = Bun.spawn(
        [
          "ffmpeg",
          "-v",
          "error",
          "-nostdin",
          "-y",
          "-threads",
          "1",
          "-i",
          join(temp, name),
          "-filter_threads",
          "1",
          "-af",
          "silenceremove=start_periods=1:start_threshold=-52dB:start_silence=0.07",
          "-ar",
          "24000",
          "-ac",
          "1",
          "-b:a",
          "64k",
          pending,
        ],
        { stderr: "inherit" },
      )
      if ((await ff.exited) || Bun.file(pending).size <= 1000) throw new Error("Failed to encode " + path)
      // Publish only complete recordings. Failed runs can resume via --missing.
      await rename(pending, path)
    }
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      missing: { type: "boolean" },
      "dry-run": { type: "boolean" },
      lang: { type: "string", multiple: true },
      id: { type: "string", multiple: true },
    },
  })
  if (values.help) {
    console.log(help)
    return
  }
  if (positionals.length > 1) throw new Error("Expected a single model directory")
  const models = resolve(positionals[0] ?? ".")
  const list = (items: string[]) =>
    new Set(items.flatMap((item) => item.split(",").map((value) => value.trim())))
  const ids = list(values.id ?? [])
  const known = new Set(phrases.map((item) => item.id))
  for (const id of ids) if (!known.has(id)) throw new Error("Unknown phrase ID: " + id)
  const selected = phrases.filter((item) => !ids.size || ids.has(item.id))
  const jobs: { lang: Language; model: string; items: Phrase[] }[] = []
  for (const key of list(values.lang ?? Object.keys(voices))) {
    if (!Object.hasOwn(voices, key)) throw new Error("Unknown language: " + key)
    const lang = key as Language
    const items = selected.filter((item) => !values.missing || !Bun.file(clip(item, lang)).size)
    for (const item of items)
      if (!item[lang].trim() || /[\r\n]/.test(item[lang]))
        throw new Error("Expected one line for " + item.id + " in " + lang)
    const model = join(models, voices[lang] + ".onnx")
    console.log(new Date().toISOString(), "INFO", "language=" + lang, "clips=" + items.length)
    if (items.length) jobs.push({ lang, items, model })
  }
  if (values["dry-run"] || !jobs.length) return
  for (const { model } of jobs)
    for (const path of [model, model + ".json"])
      if (!Bun.file(path).size) throw new Error("Missing or empty model file: " + path)
  for (const program of ["piper", "ffmpeg"])
    if (!Bun.which(program)) throw new Error("Missing executable: " + program)
  await mkdir(output, { recursive: true })
  await mkdir("tmp", { recursive: true })
  for (const { lang, model, items } of jobs) {
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize)
      await render(model, lang, batch)
      console.log(
        new Date().toISOString(),
        "INFO",
        "language=" + lang,
        "completed=" + (i + batch.length) + "/" + items.length,
      )
    }
  }
}
try {
  await main()
} catch (e) {
  console.error(new Date().toISOString(), "ERROR", e instanceof Error ? e.message : String(e))
  process.exitCode = 1
}
