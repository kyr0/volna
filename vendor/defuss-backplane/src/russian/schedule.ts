export type Rating = "again" | "hard" | "good" | "easy"
export type Review = {
  id: string
  due: number // Unix milliseconds
  interval: number // milliseconds
  reps: number // includes lapses, so an old grade cannot be replayed
  ease: number
  lapses: number
}

const minute = 60_000
const day = 1440 * minute

export function newCard(id: string, now: number): Review {
  return { id, due: now, interval: 0, reps: 0, ease: 2.5, lapses: 0 }
}

/** SM-2-style adaptive intervals. The client previews this same transition. */
export function review(previous: Review | undefined, id: string, rating: Rating, now: number): Review {
  const card = previous ?? newCard(id, now)
  if (card.id !== id) throw new TypeError("Mismatched card")
  const learning = card.interval < day
  let delay: number
  let ease = card.ease
  switch (rating) {
    case "again":
      delay = minute
      ease -= 0.2
      break
    case "hard":
      delay = learning ? 10 * minute : card.interval * 1.2
      ease -= 0.15
      break
    case "good":
      delay = learning ? day : card.interval === day ? 3 * day : card.interval * ease
      break
    case "easy":
      delay = learning ? 4 * day : Math.max(4 * day, card.interval * ease * 1.3)
      ease += 0.15
      break
    default:
      throw new TypeError("Invalid rating")
  }
  const interval = Math.min(3650 * day, Math.round(delay / minute) * minute)
  return {
    id,
    interval,
    due: now + interval,
    reps: card.reps + 1,
    ease: Math.min(3, Math.max(1.3, Math.round(ease * 100) / 100)),
    lapses: card.lapses + (!learning && rating === "again" ? 1 : 0),
  }
}
