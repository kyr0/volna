import { expect, test } from "bun:test"
import { loadLfm } from "../src/local/lfm"

test("cancelled WebGPU loads exit before capability checks or downloads", async () => {
  const progress: string[] = []
  const reason = new Error("Stopped")
  await expect(
    loadLfm({
      signal: AbortSignal.abort(reason),
      onProgress: (event) => progress.push(event.status),
      onDeviceLost: (message) => progress.push(message),
    }),
  ).rejects.toBe(reason)
  expect(progress).toEqual([])
})
