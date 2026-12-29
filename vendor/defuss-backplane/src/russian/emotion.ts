import { moods, type Mood } from "../../../../src/learning/content.js"

/** Hold only possible control bytes. Ordinary deltas leave synchronously. */
export function emotions(onMood: (mood: Mood) => void, onText: (text: string) => void) {
  let pending = ""
  function push(part: string) {
    pending += part
    while (pending) {
      const start = pending.indexOf("[")
      if (start === -1) {
        onText(pending)
        pending = ""
        return
      }
      if (start > 0) {
        onText(pending.slice(0, start))
        pending = pending.slice(start)
      }
      const end = pending.indexOf("]")
      if (end === -1 && pending.length <= 20) return
      if (end === -1 || end > 20) {
        onText("[")
        pending = pending.slice(1)
        continue
      }
      const tag = pending.slice(1, end).trim().toLowerCase() as Mood
      onMood(moods.includes(tag) ? tag : "neutral")
      pending = pending.slice(end + 1)
    }
  }
  return {
    push,
    finish() {
      if (pending && !/^\[[a-z]*$/i.test(pending)) onText(pending)
      pending = ""
    },
  }
}
