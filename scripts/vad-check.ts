import { clip } from "../src/learning/dialogue"
/** Reproducible segmentation smoke test on the bundled synthetic speech. Requires ffmpeg. */
import { createVoiceDetector } from "defuss-vad/silero-node"
import { phrases, lessons, cardsFor } from "../src/learning/content"
import { detectorOptions } from "../src/voice/mic-gate"
import { createFramer, type MicFrame } from "../src/voice/mic-frames"

const wordsOnly = Bun.argv.includes("--words")
const samplesToCheck = wordsOnly ? cardsFor("", lessons[0], new Map(), true) : phrases
const detector = await createVoiceDetector(detectorOptions)
const rate = 48000
try {
  for (const lang of wordsOnly ? ["ru"] : ["ru", "en", "de"]) {
    const misses: string[] = [],
      splits: string[] = []
    for (const phrase of samplesToCheck) {
      const path = "public/voice/" + clip(phrase, lang as "en" | "de" | "ru")
      const ff = Bun.spawnSync([
        "ffmpeg",
        "-v",
        "error",
        "-nostdin",
        "-i",
        path,
        "-ar",
        String(rate),
        "-ac",
        "1",
        "-f",
        "f32le",
        "pipe:1",
      ])
      if (ff.exitCode !== 0) throw new Error("Cannot decode " + path)
      const samples = new Float32Array(new Uint8Array(ff.stdout).buffer)
      const frames: MicFrame[] = []
      const feed = createFramer(rate, (frame) => frames.push(frame))
      feed(new Float32Array(rate / 2))
      feed(samples)
      feed(new Float32Array(rate))
      await detector.reset()
      let starts = 0,
        ends = 0
      for (const { vad } of frames) {
        const event = await detector.process(vad)
        if (event.onVoiceStart) starts++
        if (event.onVoiceEnd) ends++
      }
      if (starts !== ends) throw new Error("Unclosed detection for " + path)
      if (starts === 0) misses.push(phrase.id)
      if (starts > 1) splits.push(phrase.id)
    }
    console.log(
      JSON.stringify({
        lang,
        total: samplesToCheck.length,
        detected: samplesToCheck.length - misses.length,
        misses,
        splits,
      }),
    )
  }
} finally {
  await detector.destroy()
}
