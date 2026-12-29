export const moods = ["neutral", "happy", "curious", "surprised", "encouraging", "thoughtful", "sad"] as const
export type Mood = (typeof moods)[number]
export type Native = "en" | "de"
export type Phrase = { id: string; image?: string; ru: string; en: string; de: string; mood: Mood }
export const roles = {
  woman: ["Woman", "Frau"],
  man: ["Man", "Mann"],
  girl: ["Girl", "Mädchen"],
  boy: ["Boy", "Junge"],
  mom: ["Mom", "Mama"],
  dad: ["Dad", "Papa"],
  teenGirl: ["Girl", "Mädchen"],
  teenBoy: ["Boy", "Junge"],
  friend: ["Friend", "Freund"],
  stylist: ["Stylist", "Friseur"],
  teacher: ["Teacher", "Lehrkraft"],
  grandma: ["Grandma", "Oma"],
  grandpa: ["Grandpa", "Opa"],
  seller: ["Seller", "Verkauf"],
  customer: ["Customer", "Kunde"],
  waiter: ["Waiter", "Kellner"],
  guest: ["Guest", "Gast"],
  cashier: ["Cashier", "Kasse"],
  courier: ["Courier", "Lieferdienst"],
  neighbor: ["Neighbor", "Nachbar"],
  passenger: ["Passenger", "Fahrgast"],
  driver: ["Driver", "Fahrer"],
  agent: ["Agent", "Service"],
  reception: ["Reception", "Empfang"],
  doctor: ["Doctor", "Arzt"],
  patient: ["Patient", "Patient"],
  nurse: ["Nurse", "Pflegekraft"],
  pharmacist: ["Pharmacist", "Apotheker"],
  attendant: ["Attendant", "Bordpersonal"],
  traveler: ["Traveler", "Reisender"],
  partnerF: ["She", "Sie"],
  partnerM: ["He", "Er"],
  anya: ["Anya", "Anja"],
  learner: ["Learner", "Lernende"],
  colleague: ["Colleague", "Kollege"],
  clerk: ["Clerk", "Schalter"],
} as const
export type Role = keyof typeof roles
export type Lesson = {
  id: string
  en: string
  de: string
  ru: string
  speakers: readonly [Role, Role]
  lines: Phrase[]
  words: Phrase[]
}
export function scene(
  id: string,
  en: string,
  de: string,
  ru: string,
  a: Role,
  b: Role,
  source: string,
): Lesson {
  const sections = source.trim().split(/\n\s*\n/)
  function rows(kind: "l" | "w", section: string) {
    return section
      .trim()
      .split(/\n/)
      .map((row, i): Phrase => {
        const fields = row
          .trim()
          .split("|")
          .map((x) => x.trim())
        const mood = kind === "l" ? (fields.shift() as Mood) : "neutral"
        if (fields.length !== 3 || fields.some((x) => !x) || !moods.includes(mood))
          throw new Error("Invalid row in " + id + " · " + row)
        const [ru, en, de] = fields
        return { id: id + "-" + kind + i, ru, en, de, mood }
      })
  }
  if (sections.length !== 2) throw new Error("Expected dialogue and vocabulary in " + id)
  const lines = rows("l", sections[0]),
    words = rows("w", sections[1])
  if (lines.length !== 6 || words.length !== 6) throw new Error("Expected 6 lines and 6 cards in " + id)
  return { id, en, de, ru, speakers: [a, b], lines, words }
}
