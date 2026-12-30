import { buildTTS } from "./tts-build"
import { cp, rm, mkdir, readdir } from "node:fs/promises"
const pages = Bun.argv.includes("--static")
const dest = pages ? "dist/pages" : "dist/public"
await rm(pages ? dest : "dist", { recursive: true, force: true })
await mkdir(dest, { recursive: true })
async function bundle(config: Parameters<typeof Bun.build>[0]) {
  const build = await Bun.build({ minify: true, ...config })
  if (!build.success) throw new AggregateError(build.logs, "Bundle failed")
}
// Fail closed even for ignored, untracked files accidentally copied into public/.
async function checkModels(root: string) {
  for (const path of await readdir(root, { recursive: true })) {
    if (
      /\.(?:gguf|onnx(?:[._]data)?|safetensors|tflite|pt|pth|bin|ckpt|mlmodel|dlid|cld3q|npz|tzf)(?:\.gz)?$/i.test(
        path,
      )
    )
      throw new Error("Remove model data from " + root + "/: " + path)
  }
}
await checkModels("public")
await cp("public", dest, { recursive: true })
await buildTTS(dest)
await cp("vendor/tinyasr/asr", dest + "/asr", { recursive: true })
await cp("vendor/tinyasr/source.tar.gz", dest + "/asr/source.tar.gz")
await cp("node_modules/defuss-lid/NOTICE.md", dest + "/lid-notice.txt", { dereference: true })
await cp("node_modules/defuss-lid/LICENSE", dest + "/lid-license.txt", { dereference: true })
await cp("node_modules/defuss-lid/licenses", dest + "/licenses", { recursive: true, dereference: true })
// DBSONL loads the native lock for the build host at runtime.
if (!pages)
  await cp("node_modules/@lickle", "dist/node_modules/@lickle", { recursive: true, dereference: true })
for (const [file, out] of Object.entries({
  "src/index.html": "index.html",
  "src/theme.css": "theme.css",
  "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm": "ort-wasm-simd-threaded.wasm",
  "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs": "ort-wasm-simd-threaded.mjs",
  "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2": "latin.woff2",
  "node_modules/@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2": "cyrillic.woff2",
}))
  await cp(file, dest + "/" + out, { dereference: true })
const base = "node_modules/defuss-shadcn/dist/components/"
const styles = [
  "core",
  "button",
  "badge",
  "card",
  "dialog",
  "switch",
  "input",
  "label",
  "select",
  "progress",
  "questionnaire",
  "avatar",
  "message",
  "bubble",
  "session",
  "form",
  "accordion",
]
await Bun.write(
  dest + "/components.css",
  (
    await Promise.all(
      styles.map((name) => Bun.file(base + (name === "core" ? "" : name + "/") + name + ".min.css").text()),
    )
  ).join("\n"),
)
if (pages) await Bun.write(dest + "/.nojekyll", "")
else
  await bundle({
    entrypoints: ["vendor/defuss-backplane/src/russian/cli.ts"],
    target: "bun",
    outdir: "dist",
    naming: "server.js",
  })
await bundle({ entrypoints: ["src/voice/mic-worklet.ts"], target: "browser", outdir: dest })
await bundle({
  entrypoints: pages ? ["src/app.ts", "src/local-data.ts"] : ["src/app.ts"],
  define: { VOLNA_STATIC: String(pages) },
  target: "browser",
  format: "esm",
  outdir: dest,
  splitting: true,
  external: ["node:*"],
})
await checkModels(dest)
console.log(new Date().toISOString(), "INFO built", dest)
