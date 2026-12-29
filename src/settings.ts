import { createStore } from "defuss-store"
import { attachPersistence } from "defuss-store/persist"
import { createWebStorage } from "defuss-store/storage"
import { configure, type Env } from "../vendor/defuss-backplane/src/russian/providers/config"

type Lang = "en" | "de"
const services = ["LLM", "ASR", "TTS"] as const
const keys = ["OPENAI_API_KEY", ...services.map((s) => s + "_API_KEY")]
const options = [
  "ASR_DRIVER",
  "TTS_DRIVER",
  "TTS_VOICE",
  "TTS_VOICE_MAXIM",
  ...services.flatMap((s) => [s + "_URL", s + "_MODEL"]),
]
const defaults = { ASR_DRIVER: "http", TTS_DRIVER: "http" }
const standard = configure(defaults)
const labels = (lang: Lang) => (en: string, de: string) => (lang === "en" ? en : de)

// A revision binds tab-only keys to exactly the endpoints the user saved.
// A change in another tab cannot silently redirect those keys.
type Profile = { revision: string; remember: boolean; env: Record<string, string> }
function profile(area: "local" | "session") {
  const store = createStore<Profile>({ revision: "", remember: false, env: {} })
  const io = attachPersistence(store, {
    key: "volna:providers:v1",
    storage: createWebStorage(area),
    version: 1,
    onError: () => {}, // Never log stored values or credential parsing errors.
    validate(raw): raw is Profile {
      const p = raw as Profile | null
      return (
        !!p &&
        typeof p.revision === "string" &&
        typeof p.remember === "boolean" &&
        !!p.env &&
        typeof p.env === "object" &&
        !Array.isArray(p.env) &&
        Object.entries(p.env).every(
          ([k, v]) =>
            typeof v === "string" &&
            (area === "session" ? keys.includes(k) : options.includes(k) || (p.remember && keys.includes(k))),
        )
      )
    },
  })
  return { store, io }
}
const saved = profile("local")
const tab = profile("session")

function validate(env: Env) {
  const config = configure(env)
  for (const service of services) {
    const { url, key } = service === "LLM" ? config.chat : service === "ASR" ? config.asr : config.tts
    const raw = env[service + "_URL"]
    if ((raw && new URL(raw).search) || url.hash || url.username || url.password) throw Error()
    if (env[service + "_DRIVER"] === "realtime") {
      if (url.origin !== "wss://api.openai.com" || url.pathname !== "/v1/realtime") throw Error()
      continue
    }
    if (["ws:", "wss:"].includes(url.protocol) && (key || url.host === "api.openai.com")) throw Error()
    if (
      ["http:", "ws:"].includes(url.protocol) &&
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
      throw Error()
  }
  return env
}

export function readProviders(): Env {
  const p = saved.store.value
  const temporary =
    !p.remember && p.revision && tab.store.value.revision === p.revision ? tab.store.value.env : {}
  try {
    return validate({ ...defaults, ...p.env, ...temporary })
  } catch {
    return { ...defaults }
  }
}

export function providerFields(lang: Lang): string {
  const t = labels(lang)
  const input = (name: string, title: string, placeholder = "") => {
    const secret = keys.includes(name)
    return `<div class="form-field"><label class="label" for="provider-${name}">${title}</label>
      <input class="input" type="${secret ? "password" : name.endsWith("_URL") ? "url" : "text"}" id="provider-${name}"
        autocomplete="${secret ? "new-password" : "off"}" spellcheck="false" autocapitalize="off" placeholder="${placeholder}"></div>`
  }
  const names = {
    LLM: t("Chat", "Chat"),
    ASR: t("Speech recognition", "Spracherkennung"),
    TTS: t("Speech synthesis", "Sprachausgabe"),
  }
  const item = (service: (typeof services)[number]) => {
    const endpoint = service === "LLM" ? standard.chat : service === "ASR" ? standard.asr : standard.tts
    const driver =
      service === "LLM"
        ? ""
        : `<div class="form-field">
      <label class="label" for="provider-${service}_DRIVER">${t("Protocol", "Protokoll")}</label>
      <select class="select" id="provider-${service}_DRIVER"><option value="http">OpenAI HTTP</option>
      <option value="realtime">OpenAI Realtime</option><option value="ws">${t("WebSocket without a key", "WebSocket ohne Schlüssel")}</option></select></div>`
    return `<details class="accordion-item">
      <summary class="accordion-trigger"><span>${names[service]} · ${service}</span>
      <svg class="accordion-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></summary>
      <div class="accordion-content stack gap-2">${driver}
        ${input(service + "_URL", t("Full endpoint URL", "Vollständige URL"), endpoint.url.href)}
        ${input(service + "_MODEL", t("Model", "Modell"), endpoint.model)}
        ${service === "TTS" ? input("TTS_VOICE", t("Anya’s voice", "Anjas Stimme"), standard.tts.voice) + input("TTS_VOICE_MAXIM", t("Maxim’s voice", "Maxims Stimme"), standard.maxim.voice) : ""}
        ${input(service + "_API_KEY", service + t(" key", "-Schlüssel"), t("Optional", "Optional"))}
      </div></details>`
  }
  return `<form class="form gap-3" id="providers" lang="${lang}" autocomplete="off" novalidate>
    <p>${t("Calls go directly to each service. It must allow this site via CORS. Use HTTPS or WSS, or a loopback address for local services.", "Der Browser verbindet sich direkt. Der Dienst muss diese Seite per CORS zulassen. Nutze HTTPS oder WSS, lokal auch eine Loopback-Adresse.")}</p>
    ${input("OPENAI_API_KEY", t("OpenAI key", "OpenAI-Schlüssel"), "api.openai.com")}
    <p>${t("This key goes only to api.openai.com. Changing a service URL clears its saved service key.", "Dieser Schlüssel gilt nur für api.openai.com. Eine geänderte URL entfernt den gespeicherten Schlüssel dieses Dienstes.")}</p>
    <div class="accordion">${services.map(item).join("")}</div>
    <div class="switch-item flex items-center gap-2"><input class="switch" type="checkbox" role="switch" id="remember-keys" aria-describedby="key-warning">
      <label for="remember-keys">${t("Keep keys on this device", "Schlüssel auf diesem Gerät behalten")}</label></div>
    <p id="key-warning">${t("Keys normally last for this tab. Keeping them saves them in localStorage. Scripts on this origin can read either store. Use only a trusted device and site.", "Schlüssel gelten normalerweise für diesen Tab. Dauerhafte Schlüssel liegen im localStorage. Skripte derselben Herkunft können beide Speicher lesen. Vertraue nur bekannten Geräten und Websites.")}</p>
    <p role="alert" hidden></p>
    <div class="form-actions flex gap-2"><button type="button" class="btn" data-variant="outline" id="forget-keys">${t("Forget keys", "Schlüssel löschen")}</button>
      <button type="submit" class="btn" id="save-providers">${t("Save &amp; reload", "Speichern &amp; neu laden")}</button></div>
    </form>`
}

export function bindProviders(onChange: () => void) {
  const form = document.querySelector<HTMLFormElement>("#settings #providers")
  if (!form) return
  const t = labels(form.lang === "de" ? "de" : "en")
  const field = (name: string) =>
    form.querySelector<HTMLInputElement | HTMLSelectElement>("#provider-" + name)!
  const remember = form.querySelector<HTMLInputElement>("#remember-keys")!
  const alert = form.querySelector<HTMLElement>('[role="alert"]')!
  const previous = readProviders()
  remember.checked = saved.store.value.remember
  for (const name of options) field(name).value = previous[name] || ""
  for (const name of keys) {
    if (previous[name])
      (field(name) as HTMLInputElement).placeholder = t(
        "Saved · leave blank to keep",
        "Gespeichert · leer lassen zum Behalten",
      )
  }
  for (const service of ["ASR", "TTS"]) {
    const driver = field(service + "_DRIVER")
    const refresh = () => {
      const socket = driver.value === "ws"
      field(service + "_API_KEY").disabled = socket
      const url = field(service + "_URL") as HTMLInputElement
      url.placeholder =
        driver.value === "realtime"
          ? "wss://api.openai.com/v1/realtime"
          : socket
            ? "wss://…"
            : (service === "ASR" ? standard.asr : standard.tts).url.href
    }
    driver.onchange = refresh
    refresh()
  }
  const fail = (message: string) => {
    alert.hidden = false
    alert.textContent = message
  }
  function save(forget: boolean) {
    const env: Record<string, string> = {}
    const credentials: Record<string, string> = {}
    for (const name of options) env[name] = (forget ? previous[name] : field(name).value.trim()) || ""
    if (!forget)
      for (const name of keys) {
        const input = field(name)
        const service = name.split("_")[0]
        const url = service + "_URL"
        const keep = (previous[url] || "") === (env[url] || "")
        if (!input.disabled) credentials[name] = input.value.trim() || (keep && previous[name]) || ""
      }
    try {
      validate({ ...env, ...credentials })
    } catch {
      return fail(
        t(
          "Check endpoint URLs and keys. Use full paths without query strings. Custom WebSockets need a keyless WS or WSS endpoint.",
          "Prüfe URLs und Schlüssel. Nutze vollständige Pfade ohne Abfrageparameter. Eigene WebSockets brauchen eine WS- oder WSS-Adresse ohne Schlüssel.",
        ),
      )
    }
    try {
      const revision = crypto.randomUUID()
      const permanent = !forget && remember.checked
      const persist = (p: typeof saved, data: Profile) => {
        p.store.set(data)
        if (p.io.status().dirty && !p.io.flush()) throw Error()
      }
      if (permanent || forget) {
        if (!tab.io.clear()) throw Error()
      } else persist(tab, { revision, remember: false, env: credentials })
      persist(saved, { revision, remember: permanent, env: permanent ? { ...env, ...credentials } : env })
    } catch {
      return fail(
        t(
          "Could not save. Check site storage permissions.",
          "Speichern fehlgeschlagen. Prüfe die Speicherberechtigungen dieser Seite.",
        ),
      )
    }
    for (const name of keys) field(name).value = ""
    onChange()
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    save(false)
  }
  form.querySelector<HTMLButtonElement>("#forget-keys")!.onclick = () => save(true)
}
