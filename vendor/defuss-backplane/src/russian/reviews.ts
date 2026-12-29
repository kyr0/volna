import { DbsonlError } from "defuss-dbsonl"
import { phrases, type Phrase } from "../../../../src/learning/content.js"
import { BackplaneError } from "../core/errors.js"
import { createDb } from "../db/db.js"
import { newCard, review, type Rating, type Review } from "./schedule.js"

const scope = { app: "volna", tenant: "learner", bucket: "reviews" }
const dictionary = { ...scope, bucket: "chatwords" }
const ids = new Set(phrases.map((phrase) => phrase.id))
export type ChatWord = Phrase & { image: string }

function revisionConflict(error: unknown) {
  // An overlapping commit may be rejected one layer below Backplane's token check.
  return (
    (error instanceof BackplaneError && error.code === "REVISION_CONFLICT") ||
    (error instanceof DbsonlError && error.code === "CONFLICT")
  )
}

export function openReviews(root: string) {
  const { api, close } = createDb(root)
  async function rows<T>(bucket: typeof scope): Promise<T[]> {
    const result: T[] = []
    for (;;) {
      const page = await api.query(bucket, { offset: result.length, limit: 1000 })
      result.push(...(page.rows as T[]))
      if (page.rows.length < 1000) return result
    }
  }
  async function state() {
    const saved = await rows<Review>(scope)
    const custom = await rows<ChatWord>(dictionary)
    const localIds = new Set(custom.map((card) => card.id))
    return { reviews: saved.filter(({ id }) => ids.has(id) || localIds.has(id)), custom }
  }
  async function customWord(id: string) {
    return (await api.get(dictionary, id)) as ChatWord | null
  }
  async function checkId(id: string) {
    if (ids.has(id)) return
    if (typeof id !== "string" || !id.startsWith("word-") || !(await customWord(id)))
      throw new TypeError("Unknown phrase")
  }
  return {
    state,
    customWord,
    async addWord(card: ChatWord): Promise<ChatWord> {
      // Another tab may have translated the same form while this request was in flight.
      try {
        await api.insert(dictionary, card, { ifRevision: null })
        return card
      } catch (error) {
        if (!revisionConflict(error)) throw error
        const existing = await customWord(card.id)
        if (!existing) throw error
        return existing
      }
    },
    async list(): Promise<Review[]> {
      return (await state()).reviews
    },
    async save(id: string): Promise<void> {
      await checkId(id)
      // A repeated save must preserve the existing interval, even across tabs.
      try {
        await api.insert(scope, newCard(id, Date.now()), { ifRevision: null })
      } catch (error) {
        if (!revisionConflict(error) || !(await api.get(scope, id))) throw error
      }
    },
    async grade(id: string, rating: Rating, expectedReps: number): Promise<Review> {
      await checkId(id)
      const current = await api.getVersioned(scope, id)
      const previous = current.found ? (current.value as Review) : undefined
      if ((previous?.reps ?? 0) !== expectedReps) throw new Error("conflict")
      const next = review(previous, id, rating, Date.now())
      // The visible count catches stale tabs. A transactional compare-and-swap
      // also catches writers that read the same count before either committed.
      try {
        if (current.found) await api.replace(scope, id, next, { ifRevision: current.revision })
        else await api.insert(scope, next, { ifRevision: null })
      } catch (error) {
        if (revisionConflict(error)) throw new Error("conflict")
        throw error
      }
      return next
    },
    close,
  }
}
