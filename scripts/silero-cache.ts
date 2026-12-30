import type { Page } from "playwright-core"
import { SILERO } from "../src/voice/silero"

// Populate the same cache as a prior browser download with the identical
// installed model so browser tests exercise real VAD without a network call.
export async function primeSilero(page: Page) {
  const bytes = await Bun.file("node_modules/defuss-vad/models/silero/silero_vad.onnx").arrayBuffer()
  if (new Bun.CryptoHasher("sha256").update(bytes).digest("hex") !== SILERO.sha256)
    throw new Error("Installed Silero differs from the pinned browser model.")
  await page.evaluate(
    async ({ cache, url, base64 }) => {
      const storage = await caches.open(cache)
      const data = Uint8Array.from(atob(base64), (s) => s.charCodeAt(0))
      await storage.put(url, new Response(data))
    },
    { cache: SILERO.cache, url: SILERO.url, base64: Buffer.from(bytes).toString("base64") },
  )
}
