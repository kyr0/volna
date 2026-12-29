/** Two synchronized 32 ms mono frames, resampled from the same device clock. */
export interface MicFrame {
  vad: Int16Array
  pcm: Int16Array
}

// Windowed sinc, with fractional delays precomputed off the per-sample path.
// The same group delay on both streams keeps VAD and ASR frames aligned.
const taps = 48
const phases = 64

class Resampler {
  private readonly coefficients: Float32Array[]
  private readonly history = new Float32Array(2 * taps)
  private index = 0
  private phase = 0
  private frame: Int16Array
  private used = 0
  readonly frames: Int16Array[] = []

  constructor(
    private inputRate: number,
    private outputRate: number,
  ) {
    this.frame = new Int16Array(outputRate * 0.032)
    const cutoff = 0.9 * Math.min(1, outputRate / inputRate)
    this.coefficients = Array.from({ length: phases }, (_, p) => {
      const weights = new Float32Array(taps)
      let sum = 0
      for (let k = 0; k < taps; k++) {
        const d = k - taps / 2 + p / phases
        const x = Math.PI * cutoff * d
        const w = 0.5 + 0.5 * Math.cos((2 * Math.PI * d) / taps)
        const value = w * (x === 0 ? 1 : Math.sin(x) / x)
        weights[k] = value
        sum += value
      }
      return weights.map((x) => x / sum)
    })
  }

  push(block: Float32Array) {
    for (let i = 0; i < block.length; i++) {
      const h = this.index
      // Mirrored history avoids a modulo in the filter inner loop.
      this.history[h] = this.history[h + taps] = block[i]!
      this.index = h ? h - 1 : taps - 1
      // Accumulate in Hz, without per-block rounding drift at e.g. 44.1 kHz.
      while (this.phase < this.outputRate) {
        const filter = this.coefficients[Math.floor((this.phase * phases) / this.outputRate)]!
        let y = 0
        for (let k = 0; k < taps; k++) y += filter[k]! * this.history[h + k]!
        this.frame[this.used++] = Math.max(-32768, Math.min(32767, Math.round(32768 * y)))
        if (this.used === this.frame.length) {
          this.frames.push(this.frame)
          this.frame = new Int16Array(this.frame.length)
          this.used = 0
        }
        this.phase += this.inputRate
      }
      this.phase -= this.outputRate
    }
  }
}

export function createFramer(rate: number, send: (frame: MicFrame) => void) {
  const recognition = new Resampler(rate, 24000)
  const detection = new Resampler(rate, 16000)
  return (block: Float32Array) => {
    recognition.push(block)
    detection.push(block)
    while (recognition.frames.length && detection.frames.length) {
      send({ pcm: recognition.frames.shift()!, vad: detection.frames.shift()! })
    }
  }
}
