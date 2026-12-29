import { session } from "../../vendor/defuss-backplane/src/russian/session"
import type { Providers } from "../../vendor/defuss-backplane/src/russian/providers"
import type { Update } from "./link"

/** Same turn protocol as Link, with Backplane running inside the browser. */
export class Direct {
  private readonly runtime: ReturnType<typeof session>
  private closed = false

  constructor(
    providers: Providers,
    receive: (event: Update) => void,
    audio: (id: number, pcm: Int16Array) => void,
    private lost: () => void,
  ) {
    this.runtime = session(providers, (id, packet) => {
      if (this.closed) return
      if (packet instanceof Uint8Array) {
        // HTTP chunks may be subarrays with an odd byte offset.
        audio(id, new Int16Array(new Uint8Array(packet).buffer))
      } else {
        receive({ id, ...packet } as Update)
      }
    })
  }
  async ready() {
    if (this.closed) throw new Error("Voice session closed.")
  }
  send(data: object) {
    if (this.closed) return
    try {
      this.runtime.receive(
        data instanceof Int16Array
          ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
          : JSON.stringify(data),
      )
    } catch {
      this.close()
      this.lost()
    }
  }
  close() {
    if (this.closed) return
    this.closed = true
    this.runtime.stop()
  }
}
