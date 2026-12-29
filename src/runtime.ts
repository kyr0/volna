import { Link } from "./voice/link"
declare const VOLNA_STATIC: boolean
export const browser = VOLNA_STATIC ? await import("./browser") : undefined
export function voice(...args: ConstructorParameters<typeof Link>) {
  return browser ? new browser.Direct(browser.providers, ...args) : new Link(...args)
}
export function data(path: string, init?: RequestInit) {
  return browser ? browser.localData(path, init, browser.providers) : fetch(path, init)
}
