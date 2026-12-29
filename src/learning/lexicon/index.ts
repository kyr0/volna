import type { Phrase } from "../scene"
import { tokens, wordId } from "../token"
import { first } from "./lessons-01-34"
import { middle } from "./lessons-35-67"
import { last } from "./lessons-68-100"

export const additions: Phrase[] = []
export const cues = new Map<string, string>()
export const sceneCues = new Map<string, string[]>()

function rows(text: string, width: number) {
  return text
    .trim()
    .split("\n")
    .map((row) => {
      const values = row.split("|").map((x) => x.trim())
      if (values.length !== width || values.some((x) => !x)) throw Error("Incomplete vocabulary row " + row)
      return values
    })
}
for (const part of [first, middle, last]) {
  for (const [ru, en, de, image] of rows(part.entries, 4)) {
    const id = wordId(ru)
    if (tokens(ru)[0] !== ru || cues.has(id)) throw Error("Invalid or repeated word " + ru)
    additions.push({ id, ru, en, de, mood: "neutral" })
    cues.set(id, image)
  }
  for (const [id, image] of rows(part.pictures, 2)) {
    if (cues.has(id)) throw Error("Repeated picture " + id)
    cues.set(id, image)
  }
  for (const [id, ...props] of rows(part.scenes, 4)) {
    if (sceneCues.has(id)) throw Error("Repeated scene " + id)
    sceneCues.set(id, props)
  }
}
