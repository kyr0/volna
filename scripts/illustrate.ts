/** Compile standalone SVGs from local vector artwork. */
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { lessons, words, topicOf } from "../src/learning/content"
import { cues, sceneCues } from "../src/learning/lexicon"
import { sceneArt } from "./scene-art"

const graphics = new Map<string, string>()
for (const cue of new Set([...cues.values(), ...Array.from(sceneCues.values()).flat()])) {
  const key = Array.from(cue)
    .filter((ch) => ch !== "\ufe0f" || cue.includes("\u200d"))
    .map((ch) => ch.codePointAt(0)!.toString(16))
    .join("-")
  const original = await readFile(new URL(import.meta.resolve("@twemoji/svg/" + key + ".svg")), "utf8")
  if (
    !original.includes('viewBox="0 0 36 36"') ||
    /<(?:image|script|foreignObject|style)\b|href=|\son\w+=/i.test(original)
  )
    throw Error("Unexpected art for " + key)
  graphics.set(cue, original.replace(/^<svg [^>]+>/, "").replace(/<\/svg>\s*$/, ""))
}

function draw(cue: string, x: number, y: number, size: number) {
  const content = graphics.get(cue)
  if (!content) throw Error("Missing vector " + cue)
  return `<g transform="translate(${x} ${y}) scale(${(size / 36).toFixed(5)})">${content}</g>`
}

// Sky, horizon, dunes, foreground leaves, spot colour
const palettes = [
  ["#cddaff", "#f4efff", "#c1b6f6", "#9381d8", "#8e76d6"],
  ["#bde6ff", "#fff4d7", "#a5ded1", "#62b0ad", "#4185ac"],
  ["#ffd7bc", "#fff0d6", "#ffb5a2", "#e88982", "#e77656"],
  ["#c8eadf", "#ffffdc", "#b8dc99", "#69b499", "#48977b"],
  ["#ffcddc", "#fff6ef", "#edb5d7", "#c38abc", "#b96683"],
  ["#c0e0fc", "#edf5fd", "#a7cbef", "#7da1dc", "#6271bf"],
  ["#ffe1a3", "#fffae7", "#fbd089", "#eda463", "#d68649"],
  ["#bdece8", "#f4fffe", "#94d8dd", "#62afb9", "#327790"],
]
function cardArt(id: string, cue: string) {
  const seed = [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7)
  const [sky, haze, middle, leaf, spot] = palettes[seed % palettes.length]
  const y = 30 + ((seed >> 4) & 31),
    radius = 13 + ((seed >> 9) & 7)
  const flip = (seed >> 12) & 1 ? "translate(240 0) scale(-1 1)" : ""
  const tilt = ((seed >> 13) & 15) - 7
  const star = (x: number, y: number, size: number) =>
    `<path fill="white" transform="translate(${x} ${y}) scale(${size})" d="M0 -9Q1 -1 8 0Q1 1 0 9Q-1 1 -8 0Q-1 -1 0 -9Z"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></radialGradient>
 <clipPath id="frame"><rect width="240" height="160" rx="22"/></clipPath>
 </defs>
 <g clip-path="url(#frame)">
 <rect width="240" height="160" fill="url(#sky)"/>
 <g transform="${flip}">
 <circle cx="198" cy="${y}" r="${radius}" fill="#fffbdf" opacity=".8"/>
 <path fill="#fff" opacity=".65" d="M-9 42Q-3 32 10 34C17 17 39 22 40 34Q54 31 58 42ZM184 ${y + 14}q3-9 13-7c3-14 21-14 24 0q7-2 12 7z"/>
 <path fill="${middle}" opacity=".57" d="M-5 92Q31 ${60 + tilt} 79 102T196 99Q231 77 248 81V160H-5Z"/>
 <path fill="${middle}" d="M-4 114Q37 92 116 119Q205 145 242 95V160H-4Z"/>
 <path fill="${haze}" d="M-5 145Q107 91 250 137V163H-5Z"/>
 <path fill="${leaf}" d="M-3 84Q20 91 29 136Q31 106 54 100Q54 129 36 144Q54 135 69 148L58 162H-3ZM240 102Q215 105 208 145Q201 125 183 130Q186 150 194 160H244Z"/>
 <path fill="none" stroke="#fff" opacity=".53" stroke-width="2" stroke-linecap="round" d="M6 105Q17 121 23 162M44 118L26 158M231 117Q217 134 214 159M197 143L212 159"/>
 <circle cx="31" cy="83" r="3" fill="${spot}" opacity=".65"/>
 ${star(42, y + 18, 1.05)}${star(58, y + 7, 0.56)}${star(185, 91 + tilt, 0.75)}
 </g>
 <circle cx="120" cy="75" r="63" fill="url(#glow)"/>
 <ellipse cx="120" cy="135" rx="49" ry="6" fill="${spot}" opacity=".24"/>
 ${draw(cue, 65, 21, 110)}
 </g></svg>`
}
const seen = new Set<string>()
async function save(path: string, svg: string) {
  if (seen.has(svg)) throw Error("Duplicate illustration " + path)
  seen.add(svg)
  const credit =
    "<desc>Adapted Twemoji graphics by Twitter and contributors, https://github.com/jdecked/twemoji, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/</desc>"
  await writeFile("public/" + path + ".svg", svg.replace(/^(<svg [^>]+>)/, "$1" + credit) + "\n")
}
await mkdir("public/pictures", { recursive: true })
await mkdir("public/scenes", { recursive: true })
for (const p of words) await save("pictures/" + p.id, cardArt(p.id, cues.get(p.id)!))
for (const l of lessons)
  await save("scenes/" + l.id, sceneArt(l.id, topicOf(l).id, sceneCues.get(l.id)!, draw))
console.log(
  "Illustrated",
  words.length,
  "cards and",
  lessons.length,
  "lessons with",
  graphics.size,
  "local vectors",
)
