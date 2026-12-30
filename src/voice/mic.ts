import { createVoiceDetector } from "defuss-vad/silero-web"
import { sileroUrl } from "./silero"
import type { MicFrame } from "./mic-frames"
import { detectorOptions, MicGate, type MicCallbacks } from "./mic-gate"
export type { MicCallbacks } from "./mic-gate"

async function detector(debounceOff = detectorOptions.debounceOff, signal?: AbortSignal) {
  return createVoiceDetector({
    modelUrl: await sileroUrl(signal),
    wasmPaths: new URL(".", document.baseURI).href,
    cache: false,
    ...detectorOptions,
    debounceOff,
  })
}

/** Initialize the local model and cached ONNX session without opening a device. */
export async function warmMic(): Promise<void> {
  const instance = await detector()
  await instance.destroy()
}

/** Start from a user gesture. stop() cancels capture, without committing a turn. */
export async function startMic(
  callbacks: MicCallbacks,
  signal?: AbortSignal,
  silenceFrames = detectorOptions.debounceOff,
): Promise<() => void> {
  signal?.throwIfAborted()
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
    throw new Error("Microphone practice requires HTTPS or localhost and AudioWorklet support.")
  }
  const context = new AudioContext({ latencyHint: "interactive" })
  const setup = new AbortController()
  let stream: MediaStream | undefined
  let source: MediaStreamAudioSourceNode | undefined
  let worklet: AudioWorkletNode | undefined
  let gate: MicGate | undefined
  let stopped = false
  let cancelSetup: (() => void) | undefined

  function stop() {
    if (stopped) return
    stopped = true
    setup.abort()
    cancelSetup?.()
    signal?.removeEventListener("abort", stop)
    window.removeEventListener("pagehide", stop)
    for (const track of stream?.getTracks() ?? []) track.stop()
    source?.disconnect()
    worklet?.disconnect()
    worklet?.port.close()
    gate?.close()
    void context.close()
  }
  function fail(error: unknown) {
    if (stopped) return
    stop()
    callbacks.onError(error instanceof Error ? error : new Error(String(error)))
  }
  signal?.addEventListener("abort", stop, { once: true })
  window.addEventListener("pagehide", stop, { once: true })

  try {
    const ready = Promise.all([
      context.resume(),
      context.audioWorklet.addModule("mic-worklet.js"),
      detector(silenceFrames, setup.signal).then((instance) => {
        gate = new MicGate(instance, callbacks)
        if (stopped) gate.close()
        return gate
      }),
    ])
    // Cold ONNX startup can take longer than the first utterance. Do not
    // start the device clock until both the gate and the worklet are ready.
    const inputReady = ready.then(() => {
      setup.signal.throwIfAborted()
      return navigator.mediaDevices
        .getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        .then((input) => {
          // Permission can resolve after cancellation or a failed module load.
          if (stopped) for (const track of input.getTracks()) track.stop()
          else stream = input
          return input
        })
    })
    // A user can leave a permission request unanswered indefinitely.
    const cancelled = new Promise<never>((_, reject) => {
      cancelSetup = () => reject(new DOMException("Microphone cancelled", "AbortError"))
    })
    const [[, , session], mic] = await Promise.race([Promise.all([ready, inputReady]), cancelled])
    cancelSetup = undefined
    if (stopped) throw new DOMException("Microphone cancelled", "AbortError")

    const track = mic.getAudioTracks()[0]
    if (!track || track.readyState === "ended") throw new Error("Microphone unavailable.")
    track.onended = () => fail(new Error("Microphone disconnected."))
    source = context.createMediaStreamSource(mic)
    worklet = new AudioWorkletNode(context, "volna-mic", {
      channelCount: 1,
      channelCountMode: "explicit",
      numberOfOutputs: 0,
    })
    worklet.onprocessorerror = () => fail(new Error("Microphone processing failed."))
    // Silero is recurrent. Preserve frame order even across async callbacks.
    let pending = Promise.resolve()
    worklet.port.onmessage = ({ data }: MessageEvent<MicFrame>) => {
      pending = pending.then(() => session.consume(data)).catch(fail)
    }
    source.connect(worklet)
    return stop
  } catch (error) {
    stop()
    throw error
  }
}
