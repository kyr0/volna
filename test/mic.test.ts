import { expect, test } from "bun:test"
import { createFramer, type MicFrame } from "../src/voice/mic-frames"
import { createVoiceDetector } from "defuss-vad/silero-node"
import { MicGate, detectorOptions } from "../src/voice/mic-gate"

function frames(signal: Float32Array, rate: number, block: number) {
  const out: MicFrame[] = []
  const push = createFramer(rate, (frame) => out.push(frame))
  for (let i = 0; i < signal.length; i += block) push(signal.subarray(i, i + block))
  return out
}

test("VAD and ASR stay on the same clock through arbitrary device quantum boundaries", () => {
  for (const rate of [8000, 16000, 22050, 44100, 48000, 96000]) {
    const input = Float32Array.from({ length: 4 * rate }, (_, i) => 0.6 * Math.sin(i / 11))
    const result = frames(input, rate, 128)
    expect(result).toHaveLength(125)
    expect(result[0]!.vad).toHaveLength(512)
    expect(result[0]!.pcm).toHaveLength(768)
    expect(result).toEqual(frames(input, rate, 503))
  }
})

test("sample conversion clips instead of wrapping outside normalized PCM", () => {
  for (const amp of [-2, 2]) {
    const out = frames(new Float32Array(48000).fill(amp), 48000, 128)
    const expected = amp > 0 ? 32767 : -32768
    expect(out[1]!.pcm.every((v) => v === expected)).toBe(true)
    expect(out[1]!.vad.every((v) => v === expected)).toBe(true)
  }
})

test("downsampling preserves speech-band tones and rejects frequencies above Nyquist", () => {
  function tone(hz: number) {
    return frames(
      Float32Array.from({ length: 4800 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / 48000)),
      48000,
      128,
    )[1]!
  }
  for (const key of ["pcm", "vad"] as const) {
    expect(Math.max(...tone(1000)[key])).toBeGreaterThan(15000)
    expect(Math.max(...tone(15000)[key])).toBeLessThan(150)
  }
})

test("Silero confirms a turn before uploading pre-roll, bridges silence, and stops cleanly", async () => {
  // Synthetic voiced vowel with a moving fundamental, bounded by silence.
  const input = new Float32Array(3 * 48000)
  let phase = 0
  for (let i = 0; i < 48000; i++) {
    const t = i / 48000
    phase += (2 * Math.PI * (148 + 20 * Math.sin(5 * t))) / 48000
    const mix = (1 + Math.sin(11 * t)) / 2
    let vowel = 0
    for (let h = 1; h <= 24; h++) {
      const f = 148 * h
      const weight =
        Math.exp(-(((f - (700 - 370 * mix)) / 140) ** 2)) +
        0.6 * Math.exp(-(((f - (1100 + 900 * mix)) / 200) ** 2)) +
        0.35 * Math.exp(-(((f - 2500) / 240) ** 2))
      vowel += Math.sin(phase * h) * weight
    }
    input[i + 18000] = 0.1 * vowel * Math.sin(Math.PI * t)
  }
  const audio = frames(input, 48000, 128)
  const sent: Int16Array[] = []
  const local: Int16Array[] = []
  const order: string[] = []
  let started = -1
  let index = 0
  const gate = new MicGate(await createVoiceDetector(detectorOptions), {
    onStart() {
      order.push("interrupt")
      started = index
    },
    onFrame(frame, vad) {
      local.push(vad)
      order.push("audio")
      sent.push(frame)
    },
    onEnd() {
      order.push("end")
    },
    onError(e) {
      throw e
    },
    onLevel(level) {
      if (level < 0 || level > 1) throw Error("Invalid meter level")
    },
  })
  try {
    for (const frame of audio) {
      await gate.consume(frame)
      index++
    }
    expect(order.at(0)).toBe("interrupt")
    expect(order.at(-1)).toBe("end")
    expect(order.filter((x) => x !== "audio")).toEqual(["interrupt", "end"])
    const offset = audio.findIndex((f) => f.pcm === sent[0])
    expect(offset).toBeGreaterThan(0)
    expect(offset).toBeLessThan(started)
    expect(sent.every((pcm, i) => audio[offset + i]?.pcm === pcm)).toBe(true)
    expect(local.length).toBe(sent.length)
    expect(local.every((pcm, i) => audio[offset + i]?.vad === pcm)).toBe(true)
    expect(sent.length + offset).toBeLessThan(audio.length)
  } finally {
    gate.close()
  }
  const count = sent.length
  for (const frame of audio) await gate.consume(frame)
  expect(sent).toHaveLength(count)
}, 20000)
