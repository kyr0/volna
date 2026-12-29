/** Materialize the offline recordings locally, preserving clips regenerated with cache.ts. */
import { mkdir, readdir, writeFile } from "node:fs/promises"

const dir = "public/voice"
await mkdir(dir, { recursive: true })
const present = new Set(await readdir(dir))
for (const source of ["vendor/voices", "vendor/male"])
  for (const part of (await readdir(source)).sort()) {
    if (!part.endsWith(".zip")) continue
    const archive = new Bun.Archive(Bun.file(source + "/" + part))
    for (const [name, clip] of await archive.files()) {
      if (!/^[\w-]+-(ru|en|de|maxim)\.mp3$/.test(name)) throw new Error("Unexpected clip path in " + part)
      if (!present.has(name)) await writeFile(dir + "/" + name, await clip.bytes(), { flag: "wx" })
    }
  }
