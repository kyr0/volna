import { expect, test } from "bun:test"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { lessons, words } from "../src/learning/content"
import { openReviews } from "../vendor/defuss-backplane/src/russian/reviews"
import { review, type Rating } from "../vendor/defuss-backplane/src/russian/schedule"

const word = words[0]!.id
const line = lessons[0]!.lines[0]!.id

test("intervals grow with recall and lapse returns to learning without reusing the revision", () => {
  const now = 123456
  let card = review(undefined, word, "good", now)
  expect(card.due).toBe(now + 86400000)
  for (let i = 0; i < 5; i++) {
    const choices = (["again", "hard", "good", "easy"] as const).map((r) => review(card, word, r, card.due))
    const intervals = choices.map((c) => c.interval)
    expect(intervals.every((t, i) => !i || t > intervals[i - 1]!)).toBe(true)
    expect(choices[2]!.interval).toBeGreaterThan(card.interval)
    card = choices[2]!
  }
  const lapse = review(card, word, "again", card.due)
  expect(lapse.interval).toBe(60_000)
  expect(lapse.lapses).toBe(1)
  expect(lapse.ease).toBeLessThan(card.ease)
  expect(lapse.reps).toBe(card.reps + 1)
  expect(review(lapse, word, "good", lapse.due).interval).toBe(86400000)
})

test("saved phrases and word grades survive reopen and repeated saves", async () => {
  const root = await mkdtemp(join(tmpdir(), "volna-cards-"))
  let db = openReviews(root)
  try {
    expect(await db.list()).toEqual([])
    await Promise.all([db.save(line), db.save(line)])
    expect(await db.list()).toMatchObject([{ id: line, reps: 0, interval: 0 }])
    const one = await db.grade(line, "easy", 0)
    const two = await db.grade(word, "hard", 0)
    await db.save(line)
    await db.close()
    db = openReviews(root)
    const stored = await db.list()
    expect(stored).toHaveLength(2)
    expect(stored).toContainEqual(one)
    expect(stored).toContainEqual(two)
    await expect(db.grade(word, "good", 0)).rejects.toThrow("conflict")
    await expect(db.save("unknown")).rejects.toThrow("Unknown phrase")
    await expect(db.grade("unknown", "again", 0)).rejects.toThrow("Unknown phrase")
    await expect(db.grade(word, "invalid" as Rating, 1)).rejects.toThrow("Invalid rating")
    expect(await db.list()).toEqual(stored)
  } finally {
    await db.close()
    await rm(root, { recursive: true, force: true })
  }
})

test("exactly one concurrent grade succeeds on both insertion and replacement", async () => {
  const root = await mkdtemp(join(tmpdir(), "volna-race-"))
  const db = openReviews(root)
  try {
    for (let reps = 0; reps < 3; reps++) {
      const outcomes = await Promise.allSettled([db.grade(word, "hard", reps), db.grade(word, "easy", reps)])
      expect(outcomes.filter((r) => r.status === "fulfilled")).toHaveLength(1)
      expect(outcomes.find((r) => r.status === "rejected")?.reason.message).toBe("conflict")
      expect(await db.list()).toMatchObject([{ id: word, reps: reps + 1 }])
    }
  } finally {
    await db.close()
    await rm(root, { recursive: true, force: true })
  }
})
