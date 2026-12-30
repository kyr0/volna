import type { VoiceDetector } from "defuss-vad/silero-web"
import type { MicFrame } from "./mic-frames"

export interface MicCallbacks {
  onStart(): void
  onFrame(pcm: Int16Array, mono16k: Int16Array): void
  onEnd(): void
  onLevel(level: number): void
  onError(error: Error): void
}

export const detectorOptions = {
  hopSize: 512,
  threshold: 0.5,
  rmsFloor: 0.004,
  debounceOn: 1, // 32 ms confirmation before muting the tutor.
  debounceOff: 16, // Bridge short pauses within a sentence (512 ms).
}

export class MicGate {
  private preRoll: MicFrame[] = []
  private closed = false
  private ticks = 0
  constructor(
    private detector: VoiceDetector,
    private callbacks: MicCallbacks,
  ) {}

  async consume({ pcm, vad: input }: MicFrame) {
    if (this.closed) return
    const result = await this.detector.process(input)
    if (this.closed) return
    if (result.onVoiceStart) {
      this.callbacks.onStart() // Interrupt local audio before sending the first frame.
      for (const frame of this.preRoll) if (!this.closed) this.callbacks.onFrame(frame.pcm, frame.vad)
      this.preRoll.length = 0
    }
    if (this.closed) return
    if (result.isVoiceStable || result.onVoiceEnd) {
      this.callbacks.onFrame(pcm, input)
      if (!this.closed && result.onVoiceEnd) this.callbacks.onEnd()
    } else {
      // Silence remains local, except for 288 ms preceding a confirmed onset.
      this.preRoll.push({ pcm, vad: input })
      if (this.preRoll.length > 9) this.preRoll.shift()
    }
    if (!this.closed && ++this.ticks % 2 === 0) this.callbacks.onLevel(Math.min(1, 8 * result.rms))
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.preRoll.length = 0
    void this.detector.destroy()
  }
}
