import { join } from "node:path"

// The worker and ONNX Runtime must use the same ABI. Silero has a separate runtime.
const wasm = "ort-wasm-simd-threaded.wasm"
const digest = "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d"

export async function buildTTS(dest: string) {
  const output = join(dest, "tts")
  const bytes = await Bun.file(join("node_modules/ort-speech/dist", wasm)).bytes()
  if (new Bun.CryptoHasher("sha256").update(bytes).digest("hex") !== digest)
    throw new Error("The speech worker requires the ONNX Runtime Web 1.31.1 WASM build.")
  await new Bun.Archive(Bun.file("vendor/speech/runtime.tar.gz")).extract(output)
  await Bun.write(join(output, wasm), bytes)
  // Ship the matching GPL eSpeak source beside its compiled bridge and license.
  await Bun.write(join(output, "source.tar.gz"), Bun.file("vendor/speech/source.tar.gz"))
}
