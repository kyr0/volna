// Layered picture-book settings. The caller supplies three concept drawings
// for the individual dialogue, each fitting a square in this coordinate space.
type Draw = (cue: string, x: number, y: number, size: number) => string
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const path = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`
const line = (d: string, color: string, w = 2) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`
const oval = (x: number, y: number, rx: number, ry: number, fill: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
const group = (transform: string, art: string) => `<g transform="${transform}">${art}</g>`
const at = (x: number, y: number, art: string) => group(`translate(${x} ${y})`, art)
const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join("")
const gradient = (id: string, a: string, b: string) =>
  `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
const spark = (x: number, y: number, scale: number, color = "#fffbed") =>
  group(`translate(${x} ${y}) scale(${scale})`, path("M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9", color))
const cloud = (x: number, y: number, scale: number) =>
  group(
    `translate(${x} ${y}) scale(${scale})`,
    path("M-37 0a10 10 0 0 1 12-10c4-21 34-21 40-3q15-9 22 3a9 9 0 0 1 9 10Z", "#fff9ed"),
  )
const plant = at(
  0,
  0,
  path("M0 0Q-21-9-18-28Q-4-25 0-6Q1-34 20-40Q22-17 0 0", "#288e7c") +
    path("M0-2Q-10-28-3-46Q11-33 0-2M3-2Q10-24 26-21Q21-6 3-2", "#5ebe8b") +
    path("M-15-2H15L11 19H-11Z", "#dd765b") +
    rect(-17, -5, 34, 6, "#ffac80", 3),
)
const tree = oval(0, -29, 13, 22, "#4baf90") + line("M0 0V-32M0-17L-6-23M0-24L5-29", "#287c70", 3)
const twigs =
  path("M0 0H63Q34 7 0 73Z", "#388c79") +
  oval(10, 38, 12, 23, "#51ac83") +
  oval(30, 8, 15, 21, "#5ab88a") +
  oval(54, 0, 20, 13, "#8ac973")
const skyline = repeat(8, (i) => {
  const h = [79, 62, 43, 38, 51, 29, 65, 84][i],
    w = 46
  return at(
    i * w - 4,
    143 - h,
    rect(0, 0, w, h, ["#bd879f", "#edb090", "#c69ab2", "#f3bb91"][i % 4]) +
      path("M-2 0L23-14 48 0V3H-2Z", i % 2 ? "#af687e" : "#826791") +
      repeat(3, (n) => rect(8 + n * 12, 11, 6, 11, "#ffe7b0", 2)) +
      repeat(3, (n) => rect(8 + n * 12, 28, 6, 10, n % 2 ? "#fbe3af" : "#936f90", 2)),
  )
})
const ridge =
  path("M0 90Q62 49 150 92T360 68V154H0Z", "#89c9ac") +
  path("M0 78Q86 125 198 92Q276 67 360 109V160H0Z", "#52aa92")
const horizon = rect(0, 135, 360, 65, "url(#ground)") + line("M0 135H360", "#fff8e4", 3)
const road =
  rect(0, 130, 360, 70, "#806f94") +
  rect(0, 127, 360, 7, "#ffdaaf") +
  repeat(8, (i) => rect(48 * i - 6, 181, 31, 4, "#ffe6c1", 2))
const windowArt = (night: boolean) =>
  `<clipPath id="window"><path d="M12 114V52a42 42 0 0 1 84 0v62Z"/></clipPath>
<g clip-path="url(#window)">${rect(9, 8, 92, 111, "url(#sky)")}
${
  night
    ? oval(38, 39, 12, 12, "#ffeba7") + spark(71, 32, 0.65) + spark(26, 67, 0.45)
    : oval(38, 40, 13, 13, "#ffe898") + cloud(66, 57, 0.58)
}
${ridge}${line("M54 10V115M7 67H99", "#fffcf2", 4)}</g>` +
  line("M12 114V52a42 42 0 0 1 84 0v62Z", "#fff8ec", 5) +
  rect(4, 113, 100, 7, "#fffcf1", 3)
const pendant = (x: number, y: number) =>
  at(
    x,
    y,
    line("M0-90V-14", "#80556b", 2) +
      oval(0, 6, 29, 29, "url(#glow)") +
      oval(0, 4, 8, 8, "#fff4b1") +
      rect(-6, -18, 12, 11, "#935683", 4) +
      path("M-20 4Q-16-13 0-13Q16-13 20 4Z", "#e8725a") +
      rect(-21, 2, 42, 4, "#ffb273", 2),
  )
const awning = repeat(12, (i) =>
  at(i * 30, 0, path("M0 0H30V16a15 15 0 0 1-30 0Z", i % 2 ? "#fff1c7" : "#ec7162")),
)
const shelves = (books: boolean) =>
  at(
    265,
    34,
    rect(-3, 34, 89, 6, "#ad6957", 3) +
      (books
        ? repeat(5, (i) =>
            rect(
              i * 10,
              3 + (i % 3) * 4,
              9,
              31 - (i % 3) * 4,
              ["#a075c1", "#ffae64", "#389786", "#e57774", "#675799"][i],
              1,
            ),
          ) + group("translate(67 22) scale(.57)", plant)
        : repeat(3, (i) =>
            at(
              i * 29,
              0,
              rect(1, 10, 22, 24, ["#ffe9be", "#faad85", "#9cd3bb"][i], 5) +
                rect(3, 7, 18, 6, "#b3775e", 2) +
                oval(12, 21, 5, 5, "#fff9e2"),
            ),
          )),
  )
const tabletop =
  rect(0, 121, 360, 79, "url(#ground)") +
  line("M0 122H360M0 177H360", "#ffdaa2", 2) +
  path("M93 122H267L301 200H59Z", "#fff0d4") +
  line("M102 123L73 200M258 123L287 200", "#ee9979", 3)
const rug = horizon + oval(180, 163, 159, 27, "#faad8e") + oval(180, 161, 151, 23, "#ffe4b2")

function interior(id: string, topic: string) {
  const shop = ["market", "food-bakery", "food-checkout", "food-groceries", "town-clothes"].includes(id)
  const meal =
    topic === "food" ||
    ["cafe", "free-guest", "couple-late", "teen-plans", "kid-snack", "kid-sorry"].includes(id)
  const night = [
    "kid-dark",
    "kid-bedtime",
    "teen-game",
    "free-sofa",
    "free-tv",
    "couple-quiet",
    "food-dinner",
    "couple-late",
  ].includes(id)
  const desk = topic === "teens" || ["town-work", "kid-school", "town-post"].includes(id)
  const tiled = [
    "home-hands",
    "home-bath",
    "home-shower",
    "home-teeth",
    "home-laundry",
    "kid-toilet",
    "food-dishes",
    "town-hair",
  ].includes(id)
  const clinic = topic === "health" && id !== "care-allergy" && id !== "care-cold"
  const bg = night
    ? ["#413470", "#9571a7"]
    : clinic
      ? ["#81cbd4", "#dbf7e9"]
      : tiled
        ? ["#7fcadd", "#eff9f7"]
        : shop
          ? ["#ffc690", "#ffe8b5"]
          : meal
            ? ["#ffac80", "#ffe5ae"]
            : desk
              ? ["#b9abe8", "#ffe1c9"]
              : ["#e8a7ae", "#ffe6cb"]
  let room = rect(0, 0, 360, 200, "url(#wall)")
  if (tiled || clinic) {
    room += `<g opacity=".43">${repeat(12, (i) => line(`M${i * 32} 0v135`, "#fff", 1.5))}${repeat(4, (i) => line(`M0 ${i * 32}h360`, "#fff", 1.5))}</g>`
  }
  room += windowArt(night)
  if (clinic) {
    room += rect(278, 18, 56, 48, "#fffcf5", 8) + line("M306 29V55M293 42H319", "#279591", 9)
  } else if (tiled) {
    room += repeat(5, (i) =>
      oval(
        [280, 325, 309, 288, 348][i],
        [25, 34, 66, 79, 91][i],
        [9, 16, 6, 11, 5][i],
        [9, 16, 6, 11, 5][i],
        "#e8fbff",
      ),
    )
  } else if (shop) {
    room += shelves(false) + awning
  } else if (desk || meal) {
    room += shelves(desk) + pendant(131, 27)
  } else {
    room += pendant(300, 39)
    if (night) room += spark(244, 26, 0.8) + spark(112, 60, 0.55) + spark(337, 70, 0.7)
    else
      room +=
        rect(223, 17, 36, 39, "#fff9e8", 4) +
        rect(227, 21, 28, 31, "#ffa984", 2) +
        oval(241, 36, 9, 9, "#ffe3a2")
  }
  room += at(333, 113, plant)
  const floor = clinic || tiled ? horizon : meal || shop || desk ? tabletop : rug
  return {
    art: room + floor,
    sky: night ? ["#333169", "#b588bb"] : ["#88d8ec", "#fff1d2"],
    bg,
    ground:
      clinic || tiled ? ["#93d7d0", "#def5e9"] : night ? ["#966488", "#c5889a"] : ["#f2a375", "#ffd29d"],
  }
}

const rail =
  rect(0, 132, 360, 68, "#9d859c") +
  rect(0, 124, 360, 9, "#fbdaba") +
  repeat(20, (i) => rect(19 * i - 3, 165, 10, 26, "#78647d", 1)) +
  rect(0, 168, 360, 5, "#f8ebdf") +
  rect(0, 182, 360, 5, "#f8ebdf")
const streetlamp = at(
  21,
  130,
  line("M0 0V-64", "#625881", 4) +
    rect(-5, -10, 10, 10, "#625881", 3) +
    oval(0, -71, 26, 26, "url(#glow)") +
    rect(-8, -81, 16, 19, "#fff4bf", 4) +
    path("M-12-79L0-89L12-79ZM-9-64H9L4-59H-4Z", "#63557e"),
)
const terminal =
  rect(0, 0, 360, 10, "#5b839c") +
  line("M49 10V130M311 10V130M0 98H360", "#fff8e9", 6) +
  rect(0, 128, 360, 72, "url(#ground)") +
  rect(0, 124, 360, 6, "#6493a8") +
  line("M0 179H360M0 146H360M89 131L9 200M141 131L108 200M219 131L252 200M271 131L351 200", "#fff1de", 2)
const surf =
  rect(0, 86, 360, 114, "#39bac5") +
  path("M0 112Q60 102 121 116T245 108T360 100V172H0Z", "#67deda") +
  line("M4 99h24M251 101h40M61 114h46M312 122h23M111 94h17", "#effff6", 2.5) +
  path("M0 123Q117 157 199 134T360 133V200H0Z", "#fff8e5") +
  path("M0 131Q117 165 199 142T360 141V200H0Z", "url(#ground)") +
  repeat(12, (i) => oval((i * 73 + 11) % 360, 160 + ((i * 31) % 36), 3, 1.8, "#efa56b"))
const grass = repeat(5, (i) =>
  at(
    [23, 53, 140, 258, 330][i],
    [154, 181, 173, 187, 154][i],
    line("M-5-6L-1-1L1-10M6-6L4-2", "#499879", 3) + oval(3, -11, 4, 4, i % 2 ? "#fff1c8" : "#ffd065"),
  ),
)
const palm =
  path("M0 138Q35 64 21 20L30 21Q50 81 13 140Z", "#c97455") +
  path(
    "M27 27Q36-17 112 4Q64 7 27 27Q72 1 97 55Q59 31 27 27Q65 34 51 84Q39 44 27 27Q22 65 0 74V0H6Z",
    "#268576",
  ) +
  path("M27 27Q61-2 86 13Q47 15 27 27Q43 60 18 76Q21 60 27 27Q5 11 0 46V14Q13 4 27 27", "#50b784")
const raindrops = repeat(35, (i) =>
  at((i * 89 + 21) % 360, (i * 17 + 2) % 119, line("M0 0l-4 8", "#e2f5ff", 2)),
)

function landscape(id: string) {
  const beach = ["trip-holiday", "trip-beach", "trip-boat"].includes(id)
  const airport = ["trip-checkin", "trip-gate", "trip-flight", "trip-bag"].includes(id)
  const sunset = ["couple-day", "town-neighbor", "trip-hotel", "trip-boat", "kid-tired", "station"].includes(
    id,
  )
  const rain = id === "weather" || id === "free-weather"
  const winter = id === "kid-cold"
  const bg = sunset
    ? ["#aa89ca", "#ffbb84"]
    : rain
      ? ["#75abc7", "#d5e4f6"]
      : winter
        ? ["#8fbce4", "#fafafa"]
        : ["#72cce1", "#fff3cd"]
  let art = rect(0, 0, 360, 200, "url(#wall)")
  if (!rain && id !== "trip-beach") {
    const x = sunset ? 92 : 267,
      y = sunset ? 61 : 31
    art += oval(x, y, 67, 67, "url(#glow)") + oval(x, y, 19, 19, "#ffedab")
  }
  art += cloud(76, 38, 0.96) + cloud(318, 58, 0.65) + cloud(11, 70, 0.52)
  let ground = ["#bde490", "#80c495"]
  if (airport) {
    art += cloud(200, 88, 1.35) + cloud(312, 108, 0.96) + terminal
    ground = ["#8bcfdb", "#fff3dd"]
  } else if (beach) {
    art += surf + palm + group("translate(360 -8) scale(-1 1)", twigs)
    ground = ["#ffe9b7", "#ffc078"]
  } else if (
    ["kid-tired", "kid-fall", "kid-outside", "free-dog", "free-park", "trip-sights"].includes(id) ||
    rain ||
    winter
  ) {
    if (winter) ground = ["#c5e3f7", "#fcf6ff"]
    art +=
      ridge +
      at(30, 123, tree) +
      group("translate(322 127) scale(1.38)", tree) +
      path("M0 113Q73 130 154 118T360 123V200H0Z", "url(#ground)") +
      path("M175 114Q105 133 153 150T90 200H222Q255 182 187 154T182 114Z", winter ? "#c8dff7" : "#ffe6ad")
    if (winter) art += repeat(30, (i) => oval((i * 71) % 360, (i * 17) % 137, 2.4, 2.4, "#fff"))
    else art += grass + twigs + group("translate(370 -6) scale(-1 1)", twigs)
    if (rain) art += raindrops
  } else {
    art += skyline + streetlamp + at(331, 131, tree)
    if (["trip-tram", "trip-platform", "trip-metro", "metro", "station"].includes(id)) art += rail
    else art += road
  }
  return { art, bg, sky: bg, ground }
}

function stage(id: string) {
  const bg = id === "teen-dance" || id === "free-guitar" ? ["#47366c", "#dd7c99"] : ["#233766", "#8f81d2"]
  const art =
    rect(0, 0, 360, 200, "url(#wall)") +
    '<g opacity=".17">' +
    path("M52 0H82L265 152H112ZM278 0H308L248 152H95Z", "#fff9d6") +
    "</g>" +
    rect(0, 132, 360, 68, "url(#ground)") +
    oval(180, 156, 151, 27, "#dd8b91") +
    oval(180, 153, 129, 20, "#ffbc99") +
    [1, -1]
      .map((s) =>
        group(
          `translate(${s < 0 ? 360 : 0} 0) scale(${s} 1)`,
          path("M0 0H68Q69 57 25 86Q41 110 45 148L0 155Z", "#bf4868") +
            path("M0 0H29Q32 61 14 86L19 152H0ZM43 0H52Q53 51 25 80Q43 32 43 0", "#963c67") +
            line("M0 80L26 86", "#f6c575", 6),
        ),
      )
      .join("") +
    line("M50-3Q180 42 310-3", "#ffda9d", 1.3) +
    repeat(11, (i) =>
      at(
        60 + i * 24,
        23 - (i - 5) ** 2 * 0.78,
        oval(0, 0, 9, 9, "url(#glow)") + oval(0, 0, 3.7, 3.7, "#ffebae"),
      ),
    )
  return { art, bg, sky: bg, ground: ["#714376", "#b56483"] }
}

function setting(id: string, topic: string) {
  if (["free-guitar", "free-piano", "free-radio", "teen-dance", "couple-date"].includes(id)) return stage(id)
  if (
    (topic === "travel" && id !== "trip-packing") ||
    [
      "metro",
      "station",
      "town-repeat",
      "town-neighbor",
      "food-courier",
      "home-rubbish",
      "care-help",
      "couple-day",
      "hello",
      "free-park",
      "free-weather",
      "free-dog",
      "kid-tired",
      "kid-fall",
      "kid-outside",
      "kid-cold",
      "weather",
    ].includes(id)
  )
    return landscape(id)
  return interior(id, topic)
}

// The two smaller drawings frame the main subject. Concepts such as
// sounds or feelings float above the surface rather than casting a shadow.
const airborne = new Set([
  "🎶",
  "🎵",
  "✨",
  "💥",
  "💕",
  "💗",
  "💬",
  "❄️",
  "🌞",
  "🌙",
  "☀️",
  "☁️",
  "👋",
  "🔄",
  "↪️",
])
export function sceneArt(lessonId: string, topicId: string, props: string[], draw: Draw): string {
  const { art, bg, sky, ground } = setting(lessonId, topicId)
  const defs =
    gradient("wall", bg[0], bg[1]) +
    gradient("sky", sky[0], sky[1]) +
    gradient("ground", ground[0], ground[1]) +
    '<radialGradient id="glow"><stop stop-color="#fffadf" stop-opacity=".85"/><stop offset="1" stop-color="#fff0bd" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="shadow"><stop stop-color="#552954" stop-opacity=".36"/><stop offset="1" stop-color="#552954" stop-opacity="0"/></radialGradient>'
  const flipped = lessonId.length % 2 === 0
  function subject(cue: string, x: number, base: number, size: number) {
    const floating = airborne.has(cue)
    const y = floating ? base - size - 21 : base - size
    const shade = floating ? "" : oval(x, base - 1, size * 0.58, size * 0.098, "url(#shadow)")
    return shade + draw(cue, x - size / 2, y, size)
  }
  const detail =
    oval(180, 89, 116, 95, "url(#glow)") +
    spark(116, 58, 0.95) +
    spark(245, 42, 0.58) +
    spark(251, 77, 1.04) +
    spark(102, 74, 0.48)
  const foreground =
    subject(props[0], 180, 153, 114) +
    subject(props[1], 84, flipped ? 157 : 165, flipped ? 62 : 68) +
    subject(props[2], 276, flipped ? 165 : 157, flipped ? 68 : 62)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200"><defs>${defs}</defs>${art}${detail}${foreground}</svg>`
}
