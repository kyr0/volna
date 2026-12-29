/** Acoustic visemes estimated from the *playing* PCM, independent of language,
 * provider and token timing. These are continuous blends, not recognized phones. */
export class LipSync {
  private scope = new Float32Array(0)
  private spectrum = new Float32Array(0)
  private peak = 0.1
  private source: AnalyserNode | null = null
  private hzPerBin = 0
  readonly weights = { viseme_aa: 0, viseme_E: 0, viseme_O: 0, viseme_SS: 0 }

  setSource(source: AnalyserNode | null) {
    this.source = source
    if (source) {
      this.scope = new Float32Array(source.fftSize)
      this.spectrum = new Float32Array(source.frequencyBinCount)
      this.hzPerBin = source.context.sampleRate / source.fftSize
    } else {
      this.peak = 0.1
      this.weights.viseme_aa = this.weights.viseme_E = this.weights.viseme_O = this.weights.viseme_SS = 0
    }
  }

  private band(low: number, high: number) {
    const end = Math.min(this.spectrum.length, Math.ceil(high / this.hzPerBin))
    let db = -120
    for (let i = Math.ceil(low / this.hzPerBin); i < end; i++) db = Math.max(db, this.spectrum[i])
    return db
  }

  update(dt: number) {
    if (!this.source) return 0
    this.source.getFloatTimeDomainData(this.scope)
    let sum = 0
    for (const x of this.scope) sum += x * x
    const rms = Math.sqrt(sum / this.scope.length)
    this.peak = Math.max(0.06, rms, this.peak * Math.exp(-dt * 1.1))
    const level = Math.min(1, Math.max(0, (rms - 0.003) / this.peak) ** 0.6)
    this.source.getFloatFrequencyData(this.spectrum)
    const low = this.band(150, 500)
    const mid = this.band(500, 1400)
    const high = this.band(1450, 3400)
    const hiss = this.band(3900, 9200)
    // Frication narrows the teeth gap. Higher second formants favor spread lips,
    // a low spectral envelope favors rounding, and a strong first formant opens the jaw.
    const blend = (db: number) => 1 / (1 + Math.exp(-db / 4))
    const s = blend(hiss - Math.max(low, mid, high) + 2)
    const e = (1 - s) * blend(high - Math.max(low, mid) + 9)
    const o = (1 - s - e) * blend(low - mid - 6)
    const a = 1 - s - e - o
    const mix = (old: number, target: number) =>
      old + (target - old) * (1 - Math.exp(-dt * (target > old ? 58 : 29)))
    const w = this.weights
    w.viseme_aa = mix(w.viseme_aa, level * a * 0.83)
    w.viseme_E = mix(w.viseme_E, level * e * 0.86)
    w.viseme_O = mix(w.viseme_O, level * o * 0.77)
    w.viseme_SS = mix(w.viseme_SS, Math.min(1, 2 * level) * s * 0.71)
    return level
  }
}
