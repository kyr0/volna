import { startServer } from "./server.js"
import { createProviders } from "./providers/index.js"
import { resolve } from "node:path"
const port = Number(process.env.PORT || 4318)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT")
const app = startServer({
  port,
  root: resolve(process.env.VOLNA_DATA || "var/volna"),
  publicDir: resolve(import.meta.dir, "public"),
  providers: createProviders(),
})
console.log(new Date().toISOString(), "INFO Volna http://127.0.0.1:" + app.port)
for (const name of ["SIGINT", "SIGTERM"] as const)
  process.once(name, async () => {
    await app.close()
    process.exit(0)
  })
