import type { TutorAvatar } from "../avatar"
import type { Mood } from "../learning/content"

/** One audio clock for streamed PCM, offline clips and per-sentence expressions. */
export class Playback {
  private context?: AudioContext
  private analyser?: AnalyserNode
  private gain?: GainNode
  private avatar?: TutorAvatar
  private active = new Set<AudioBufferSourceNode>()
  private timeline = 0
  private completed?: () => void
  private cues: { time: number; mood: Mood }[] = []
  private raf = 0
  private _muted = false
  private pending?: Mood
  private currentMood: Mood = "neutral"
  private tutorActive = false
  rate = 1
  get muted() {
    return this._muted
  }
  get paused() {
    return this.context?.state === "suspended"
  }
  set muted(value: boolean) {
    this._muted = value
    if (this.gain) this.gain.gain.value = value ? 0 : 1
  }
  attach(avatar?: TutorAvatar) {
    this.avatar = avatar
    if (!avatar) return
    if (this.tutorActive) {
      avatar.setAnalyser(this.analyser || null)
      avatar.setEmotion(this.currentMood)
    }
  }
  ready() {
    if (!this.context) {
      this.context = new AudioContext({ latencyHint: "interactive" })
      this.analyser = this.context.createAnalyser()
      this.analyser.fftSize = 1024
      this.analyser.smoothingTimeConstant = 0.3
      this.gain = this.context.createGain()
      this.gain.gain.value = this.muted ? 0 : 1
      this.analyser.connect(this.gain).connect(this.context.destination)
    }
    return this.context.resume()
  }
  pause() {
    return this.context?.suspend()
  }
  stop() {
    cancelAnimationFrame(this.raf)
    this.completed = undefined
    this.timeline = 0
    this.pending = undefined
    this.cues = []
    for (const node of this.active) {
      node.onended = null
      node.stop()
      node.disconnect()
    }
    this.active.clear()
    this.currentMood = "neutral"
    this.tutorActive = false
    this.avatar?.setAnalyser(null)
    this.avatar?.setEmotion("neutral")
  }
  mood(mood: Mood) {
    this.pending = mood
  }
  private animate = () => {
    // Always advance the queue, even during model load or in portrait mode.
    while (this.cues.length && this.cues[0].time <= this.context!.currentTime + 0.02) {
      this.currentMood = this.cues.shift()!.mood
      this.avatar?.setEmotion(this.currentMood)
    }
    if (this.cues.length) this.raf = requestAnimationFrame(this.animate)
  }
  private schedule(audio: AudioBuffer, learner = false) {
    const context = this.context!
    const node = context.createBufferSource()
    node.buffer = audio
    node.playbackRate.value = learner ? 1 : this.rate
    if (!learner && !this.active.size) {
      this.tutorActive = true
      this.avatar?.setAnalyser(this.analyser!)
    }
    node.connect(learner ? this.gain! : this.analyser!)
    const at = Math.max(this.timeline, context.currentTime + (this.timeline ? 0.008 : 0.038))
    if (this.pending) {
      this.cues.push({ time: at, mood: this.pending })
      this.pending = undefined
      if (this.cues.length === 1) this.animate()
    }
    this.active.add(node)
    this.timeline = at + audio.duration / node.playbackRate.value
    node.onended = () => {
      node.disconnect()
      this.active.delete(node)
      if (this.active.size === 0) this.complete()
    }
    node.start(at)
  }
  pcm(samples: Int16Array, learner = false) {
    if (!samples.length) return
    const buffer = this.context!.createBuffer(1, samples.length, 24000)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) data[i] = samples[i] / 32768
    this.schedule(buffer, learner)
  }
  synthesized(samples: Float32Array, sampleRate: number) {
    if (!samples.length) throw new Error("Empty speech")
    const buffer = this.context!.createBuffer(1, samples.length, sampleRate)
    buffer.getChannelData(0).set(samples)
    this.schedule(buffer)
  }
  async cached(url: string, signal: AbortSignal) {
    const res = await fetch(url, { signal })
    if (!res.ok) throw new Error("Missing speech clip")
    const data = await this.context!.decodeAudioData(await res.arrayBuffer())
    signal.throwIfAborted()
    this.schedule(data)
  }
  finish(done: () => void) {
    this.completed = done
    if (!this.active.size) this.complete()
  }
  private complete() {
    if (!this.completed) return
    cancelAnimationFrame(this.raf)
    this.cues = []
    this.pending = undefined
    this.currentMood = "neutral"
    this.tutorActive = false
    this.avatar?.setAnalyser(null)
    this.avatar?.setEmotion("neutral")
    const fn = this.completed
    this.completed = undefined
    fn()
  }
}
