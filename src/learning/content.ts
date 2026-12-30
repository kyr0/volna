import { version } from "./dialogue"
import { additions } from "./lexicon"
import { tokens } from "./token"
import { starters } from "./starters"
import { children, teens } from "./family"
import { home, food } from "./household"
import { travel, health } from "./travel"
import { partners, leisure, errands } from "./social"
import type { Lesson, Phrase } from "./scene"

export { moods, roles, type Native, type Mood, type Phrase, type Lesson } from "./scene"

export const topics = [
  {
    id: "starter",
    en: "First conversations",
    de: "Erste Gespräche",
    ru: "Первые разговоры",
    scenes: starters,
  },
  {
    id: "children",
    en: "Children and parents",
    de: "Kinder und Eltern",
    ru: "Дети и родители",
    scenes: children,
  },
  {
    id: "teens",
    en: "Teen life and friends",
    de: "Jugend und Freunde",
    ru: "Подростки и друзья",
    scenes: teens,
  },
  { id: "partners", en: "Life as a couple", de: "Zu zweit", ru: "Жизнь вдвоём", scenes: partners },
  { id: "home", en: "Home and hygiene", de: "Haushalt und Körperpflege", ru: "Дом и гигиена", scenes: home },
  { id: "food", en: "Meals and groceries", de: "Essen und Einkaufen", ru: "Еда и покупки", scenes: food },
  {
    id: "leisure",
    en: "Hobbies and free time",
    de: "Hobbys und Freizeit",
    ru: "Хобби и отдых",
    scenes: leisure,
  },
  { id: "town", en: "Work and errands", de: "Arbeit und Erledigungen", ru: "Работа и дела", scenes: errands },
  {
    id: "travel",
    en: "Transport and vacations",
    de: "Verkehr und Urlaub",
    ru: "Транспорт и отпуск",
    scenes: travel,
  },
  {
    id: "health",
    en: "Health and doctor visits",
    de: "Gesundheit und Arztbesuche",
    ru: "Здоровье и врачи",
    scenes: health,
  },
]
export const lessons = topics.flatMap((t) => t.scenes)
export const highlights = lessons.flatMap((l) => l.words)
export const words = [...highlights, ...additions]
export const spokenLines = (l: Lesson) =>
  l.id === "hello" ? [...l.lines, version(l.lines[0], "maxim")] : l.lines
export const phrases = [...lessons.flatMap(spokenLines), ...words]
const byForm = new Map(words.map((p) => [p.ru.normalize("NFC").toLowerCase(), p]))
export const isVocabularyForm = (text: string) => byForm.has(text.normalize("NFC").toLowerCase())
const examples = new Map<string, { lesson: Lesson; line: Phrase }[]>()
const spoken = new Map<Lesson, Phrase[]>()

for (const lesson of lessons) {
  const found = new Set<Phrase>()
  for (const line of spokenLines(lesson)) {
    for (const token of new Set(tokens(line.ru))) {
      const p = byForm.get(token)
      if (!p) throw Error("Missing word " + token + " in " + line.id)
      found.add(p)
      const lines = examples.get(p.id) ?? []
      lines.push({ lesson, line })
      examples.set(p.id, lines)
    }
  }
  spoken.set(lesson, [...found])
}
export const spokenWords = (l: Lesson) => spoken.get(l)!
const sceneImages = new Map(
  lessons.flatMap((l) => spokenLines(l).map((line) => [line.id, "/scenes/" + l.id + ".svg"] as const)),
)
export const picture = (p: Phrase) => sceneImages.get(p.id) ?? "/pictures/" + (p.image ?? p.id) + ".svg"

/** Use a real example in the selected lesson/topic. Only mask whole forms, including repeats. */
export function exampleFor(p: Phrase, scope: string, current: Lesson) {
  const examplesForWord = examples.get(p.id)
  const matches = (lesson: Lesson) =>
    scope === "lesson" ? lesson === current : !scope || topicOf(lesson).id === scope
  const line = examplesForWord?.find((e) => matches(e.lesson) && tokens(e.line.ru).length > 1)?.line
  if (!line) return
  const blank = line.ru.replace(/[а-яё]+(?:-[а-яё]+)*/giu, (word) =>
    word.toLowerCase() === p.ru.toLowerCase() ? "___" : word,
  )
  if (tokens(blank).length) return { line, blank }
}
export function topicOf(l: Lesson) {
  return topics.find((t) => t.scenes.includes(l))!
}
function fold(s: string) {
  return s
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll("ß", "ss")
    .replace(/[äöüé]/g, (c) => c.normalize("NFD")[0])
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim()
}
const trilingual = ({ ru, en, de }: Pick<Phrase, "ru" | "en" | "de">) => [ru, en, de].join(" ")
const searchText = lessons.map((l) =>
  fold(
    [
      trilingual(topicOf(l)),
      trilingual(l),
      ...spokenLines(l).map(trilingual),
      ...l.words.map(trilingual),
    ].join(" "),
  ),
)
export function matchingLessons(topic: string, query: string) {
  const terms = fold(query).split(" ")
  return lessons.flatMap((l, i) =>
    (!topic || topicOf(l).id === topic) && terms.every((term) => searchText[i].includes(term)) ? [i] : [],
  )
}
export function matchesCard(p: Phrase, query: string) {
  const text = fold(trilingual(p))
  return fold(query)
    .split(" ")
    .every((term) => text.includes(term))
}
/** A view of one shared deck. Filtering never copies a review or changes its due date. */
export function cardsFor(
  scope: string,
  current: Lesson,
  saved: ReadonlyMap<string, unknown>,
  spokenOnly = false,
) {
  const scenes =
    scope === "lesson"
      ? [current]
      : scope === ""
        ? lessons
        : (topics.find((t) => t.id === scope)?.scenes ?? [])
  const forms = scenes.flatMap(spokenWords)
  if (spokenOnly) return [...new Set(forms)]
  const selected = scenes.flatMap((l) => spokenLines(l).filter((p) => saved.has(p.id)))
  return [...new Set([...selected, ...scenes.flatMap((l) => l.words), ...forms])]
}
