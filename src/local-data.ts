import type { Database } from "defuss-db"
import { phrases } from "./learning/content"
import { chatWords, requestedWords } from "../vendor/defuss-backplane/src/russian/chat-words"
import type { Providers } from "../vendor/defuss-backplane/src/russian/providers"
import type { ChatWord, openReviews } from "../vendor/defuss-backplane/src/russian/reviews"
import { newCard, review, type Rating, type Review } from "../vendor/defuss-backplane/src/russian/schedule"

type Reviews = ReturnType<typeof openReviews>
const ids = new Set(phrases.map((p) => p.id))

/** Same card identities, optimistic grades and append-only dictionary as the Bun service. */
export function localReviews(db: Database): Reviews {
  const dictionary = db.collection<ChatWord>("chatwords")
  async function state() {
    const snapshot = await db.snapshot()
    try {
      const custom = await snapshot.collection<ChatWord>("chatwords").find()
      const localIds = new Set(custom.map((p) => p.id))
      const rows = await snapshot.collection<Review>("reviews").find()
      return { custom, reviews: rows.filter((r) => ids.has(r.id) || localIds.has(r.id)) }
    } finally {
      await snapshot.close()
    }
  }
  async function write(id: string, grade?: { rating: Rating; reps: number }) {
    const receipt = await db.transaction(async (tx) => {
      if (
        !ids.has(id) &&
        (typeof id !== "string" || !id.startsWith("word-") || !(await tx.collection("chatwords").has(id)))
      )
        throw new TypeError("Unknown phrase")
      const rows = tx.collection<Review>("reviews")
      const prior = await rows.get(id)
      if (!grade && prior) return prior
      if (grade && grade.reps !== (prior?.reps ?? 0)) throw new Error("conflict")
      const next = grade ? review(prior, id, grade.rating, Date.now()) : newCard(id, Date.now())
      await rows.put(next)
      return next
    })
    return receipt.result
  }
  return {
    state,
    list: async () => (await state()).reviews,
    customWord: async (id) => (await dictionary.get(id)) ?? null,
    async addWord(card) {
      return (
        await db.transaction(async (tx) => {
          const words = tx.collection<ChatWord>("chatwords")
          const saved = await words.get(card.id)
          if (saved) return saved
          await words.insert(card)
          return card
        })
      ).result
    },
    async save(id) {
      await write(id)
    },
    grade: (id, rating, reps) => write(id, { rating, reps }),
    close: () => db.close(),
  }
}

// This file is also the module worker entry. OPFS sync handles are worker-only.
// Only data operations cross the boundary. Credentials and provider instances never do.
type Action = Exclude<keyof Reviews, "list" | "close">
type Query = { [K in Action]: [K, ...Parameters<Reviews[K]>] }[Action]
function execute(repo: Reviews, q: Query) {
  switch (q[0]) {
    case "state":
      return repo.state()
    case "save":
      return repo.save(q[1])
    case "grade":
      return repo.grade(q[1], q[2], q[3])
    case "addWord":
      return repo.addWord(q[1])
    case "customWord":
      return repo.customWord(q[1])
  }
}

function failure(error: unknown) {
  if (error instanceof Error && error.message === "Unknown phrase") return 400
  if (
    error instanceof Error &&
    (error.message === "conflict" || ("code" in error && error.code === "CONFLICT"))
  )
    return 409
  return 500
}

if (typeof document === "undefined" && "importScripts" in globalThis) {
  let store: Promise<Reviews> | undefined
  self.onmessage = async ({ data, ports }: MessageEvent<Query>) => {
    const port = ports[0]
    try {
      store ??= import("defuss-db/browser")
        .then(({ openOPFS }) => openOPFS({ namespace: "volna", name: "learner" }))
        .then(localReviews)
      const db = await store
      const result = await navigator.locks.request(
        "volna:learner:reviews",
        async () => await execute(db, data),
      )
      port.postMessage({ result })
    } catch (error) {
      port.postMessage({ status: failure(error) })
    } finally {
      port.close()
    }
  }
}

let worker: Worker | undefined
function ask<K extends Action>(
  method: K,
  ...args: Parameters<Reviews[K]>
): Promise<Awaited<ReturnType<Reviews[K]>>> {
  return new Promise((resolve, reject) => {
    const target = (worker ??= new Worker(new URL("local-data.js", document.baseURI), { type: "module" }))
    const { port1, port2 } = new MessageChannel()
    function done() {
      target.removeEventListener("error", failed)
      port1.close()
    }
    function failed() {
      done()
      if (worker === target) worker = undefined
      reject(new Error("Local storage worker unavailable"))
    }
    target.addEventListener("error", failed)
    port1.onmessage = ({ data }) => {
      done()
      if (data.status === 400) reject(new TypeError("Unknown phrase"))
      else if (data.status === 409) reject(new Error("conflict"))
      else if (data.status) reject(new Error("Local storage unavailable"))
      else resolve(data.result)
    }
    target.postMessage([method, ...args], [port2])
  })
}
const browser: Reviews = {
  state: () => ask("state"),
  list: async () => (await ask("state")).reviews,
  save: (id) => ask("save", id),
  grade: (id, rating, reps) => ask("grade", id, rating, reps),
  customWord: (id) => ask("customWord", id),
  addWord: (card) => ask("addWord", card),
  async close() {
    worker?.terminate()
    worker = undefined
  },
}

export async function localData(
  path: string,
  init: RequestInit | undefined,
  providers: Providers,
  db: Reviews = browser,
): Promise<Response> {
  const fail = (status: number, error: string) => Response.json({ error }, { status })
  try {
    if (path === "/api/state" && (init?.method ?? "GET") === "GET") {
      return Response.json({ providers: providers.status, ...(await db.state()) })
    }
    if (init?.method !== "POST") return fail(405, "Method not allowed")
    if (
      new Headers(init.headers).get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json"
    )
      return fail(415, "JSON required")
    if (typeof init.body !== "string" || new TextEncoder().encode(init.body).length > 4096)
      return fail(400, "Invalid body")
    const body = JSON.parse(init.body)
    if (path === "/api/words") {
      const words = requestedWords(body)
      if (!words) return fail(400, "Expected 1 to 16 lowercase Russian words")
      const cards = await chatWords(words, db, providers, init.signal ?? new AbortController().signal)
      return cards ? Response.json({ cards }) : fail(502, "Could not translate words")
    }
    if (path !== "/api/reviews") return fail(404, "Unknown path")
    if (body?.action === "save") {
      await db.save(body.id)
      return Response.json({ ok: true })
    }
    if (
      body?.action !== "grade" ||
      !["again", "hard", "good", "easy"].includes(body.rating) ||
      !Number.isSafeInteger(body.reps)
    )
      return fail(400, "Invalid rating")
    return Response.json(await db.grade(body.id, body.rating, body.reps))
  } catch (error) {
    const status = error instanceof SyntaxError ? 400 : failure(error)
    return fail(
      status,
      status === 409
        ? "Review changed in another tab"
        : status === 400
          ? "Invalid card or request"
          : "Browser storage unavailable",
    )
  }
}
