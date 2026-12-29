import { createFramer } from "./mic-frames"

// AudioWorkletGlobalScope is a distinct realm from Window.
declare const sampleRate: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, processor: typeof AudioWorkletProcessor): void

class MicProcessor extends AudioWorkletProcessor {
  private readonly capture = createFramer(sampleRate, (frame) => {
    this.port.postMessage(frame, [frame.pcm.buffer, frame.vad.buffer])
  })

  process(inputs: Float32Array[][]) {
    const mono = inputs[0]?.[0]
    if (mono) this.capture(mono)
    return true
  }
}

registerProcessor("volna-mic", MicProcessor)
