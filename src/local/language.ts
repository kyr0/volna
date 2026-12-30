import { LidModel, type Prediction } from "defuss-lid"
export const languages = ["de", "en", "ru"] as const
export type Language = (typeof languages)[number]
export const lidPack = {
  url: "https://huggingface.co/kyr0/fastText-pq-dno/resolve/0e4d9d937ec3a01ea5e149ad103b9a3d12c19ddb/der_3.dlid",
  sha256: "6119405a387d85683bf33b13403229d5b41759b6ded9c413850f053e0e74ff4d",
  cache: "volna-lid-v1",
}
export const isLanguage = (s: string): s is Language => languages.some((l) => l === s)
export function rank(predictions: Prediction[]) {
  return predictions
    .flatMap(({ language, score }) =>
      isLanguage(language) && Number.isFinite(score) && score > 0
        ? [{ language, probability: Math.min(1, score) }]
        : [],
    )
    .sort((a, b) => b.probability - a.probability)
}
export function classifier(bytes: ArrayBuffer) {
  const model = LidModel.fromBuffer(bytes)
  return (text: string) =>
    /\p{L}/u.test(text)
      ? rank(model.predict(text.replace(/[.!?…]+$/u, ""), { languages, k: 3, boost: false }))
      : []
}
async function verified(response: Response) {
  if (!response.ok) throw new Error("Language pack unavailable")
  const data = await response.arrayBuffer()
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data))
  if (Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("") !== lidPack.sha256)
    throw new Error("Language pack checksum mismatch")
  return { data, predict: classifier(data) }
}
async function load() {
  const { url } = lidPack
  const cache = await globalThis.caches?.open(lidPack.cache).catch(() => undefined)
  const hit = await cache?.match(url).catch(() => undefined)
  if (hit) {
    try {
      return (await verified(hit)).predict
    } catch {
      await cache?.delete(url).catch(() => {})
    }
  }
  const { data, predict } = await verified(
    await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" }),
  )
  await cache?.put(url, new Response(data)).catch(() => {})
  return predict
}
let ready: ReturnType<typeof load> | undefined
export function detector() {
  return (ready ??= load().catch((error) => {
    ready = undefined
    throw error
  }))
}
export async function identify(text: string) {
  return (await detector())(text)[0]?.language
}
