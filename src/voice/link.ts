import type { Mood } from "../learning/content"
export type Update = {
  id: number
  type: "delta" | "final" | "partial" | "error" | "warning" | "done" | "mood"
  text: string
  mood: Mood
}
export class Link {
  private socket?: WebSocket
  private starting?: Promise<void>
  constructor(
    private receive: (event: Update) => void,
    private audio: (id: number, pcm: Int16Array) => void,
    private lost: () => void,
  ) {}
  ready() {
    if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve()
    if (this.starting) return this.starting
    const ws = (this.socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/voice",
    ))
    ws.binaryType = "arraybuffer"
    ws.onmessage = (e) => {
      if (ws !== this.socket) return
      if (typeof e.data === "string") this.receive(JSON.parse(e.data))
      else this.audio(new DataView(e.data).getUint32(0, true), new Int16Array(e.data, 4))
    }
    this.starting = new Promise<void>((resolve, reject) => {
      ws.onopen = () => {
        if (ws !== this.socket) return
        this.starting = undefined
        resolve()
      }
      ws.onclose = () => {
        reject(new Error("Connection failed"))
        if (ws !== this.socket) return
        this.socket = undefined
        this.starting = undefined
        this.lost()
      }
    })
    return this.starting
  }
  close() {
    const ws = this.socket
    this.socket = undefined
    this.starting = undefined
    ws?.close()
  }
  send(data: object) {
    if (this.socket?.readyState !== WebSocket.OPEN) return
    if (this.socket.bufferedAmount > 1000000) {
      this.socket.close()
      return
    }
    if (data instanceof Int16Array) this.socket.send(data)
    else this.socket.send(JSON.stringify(data))
  }
}
