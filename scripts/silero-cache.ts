import { lidPack } from "../src/local/language"
import type { Page } from "playwright-core"
import { SILERO } from "../src/voice/silero"

// Populate the same cache as a prior browser download with the identical
// installed model so browser tests exercise real VAD without a network call.
export async function primeSilero(page: Page) {
  for (const [pack, path] of [
    [SILERO, "defuss-vad/models/silero/silero_vad.onnx"],
    [lidPack, "defuss-lid/models/fastText-pq-dno/der_3.dlid"],
  ] as const) {
    const bytes = await Bun.file("node_modules/" + path).arrayBuffer()
    if (new Bun.CryptoHasher("sha256").update(bytes).digest("hex") !== pack.sha256)
      throw new Error("Installed pack differs from the pinned browser model.")
    await page.evaluate(
      async ({ cache, url, base64 }) => {
        const storage = await caches.open(cache)
        const data = Uint8Array.from(atob(base64), (s) => s.charCodeAt(0))
        await storage.put(url, new Response(data))
      },
      { cache: pack.cache, url: pack.url, base64: Buffer.from(bytes).toString("base64") },
    )
  }
}
