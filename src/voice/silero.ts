// The pinned mirror has exactly the Silero bytes used by defuss-vad 2.0.3.
export const SILERO = {
  url: "https://huggingface.co/Narsil/silero/resolve/6a6e2d12b4f62f743fa364976313aaf36170762a/silero_vad.onnx",
  cache: "volna-silero-v1",
  sha256: "2623a2953f6ff3d2c1e61740c6cdb7168133479b267dfef114a4a3cc5bdd788f",
} as const

async function verified(response: Response) {
  if (!response.ok) return
  const bytes = await response.arrayBuffer()
  if (bytes.byteLength !== 2327524) return
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))
  if (Array.from(digest, (v) => v.toString(16).padStart(2, "0")).join("") === SILERO.sha256) return bytes
}

async function download(signal?: AbortSignal) {
  let cache: Cache | undefined
  try {
    cache = await globalThis.caches?.open(SILERO.cache)
  } catch {
    // Storage can be disabled. A verified model still works in memory.
  }
  const cached = await cache?.match(SILERO.url).catch(() => undefined)
  if (cached) {
    const bytes = await verified(cached).catch(() => undefined)
    if (bytes) return bytes
    await cache?.delete(SILERO.url).catch(() => {})
  }
  signal?.throwIfAborted()
  const response = await fetch(SILERO.url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    signal,
  })
  if (!response.ok) throw new Error("Silero download failed (HTTP " + response.status + ").")
  const bytes = await verified(response)
  if (!bytes) throw new Error("Silero checksum mismatch.")
  signal?.throwIfAborted()
  await cache?.put(SILERO.url, new Response(bytes)).catch(() => {})
  return bytes
}

// defuss-vad keys shared ONNX sessions by URL. Retain one verified Blob URL
// for the page lifetime while giving each microphone its own detector state.
let url: string | undefined
let pending: { signal?: AbortSignal; bytes: Promise<ArrayBuffer> } | undefined
export async function sileroUrl(signal?: AbortSignal) {
  signal?.throwIfAborted()
  if (url) return url
  if (!pending || pending.signal?.aborted) pending = { signal, bytes: download(signal) }
  const current = pending
  try {
    const bytes = await current.bytes
    signal?.throwIfAborted()
    return (url ??= URL.createObjectURL(new Blob([bytes])))
  } finally {
    if (pending === current) pending = undefined
  }
}
