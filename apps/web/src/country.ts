import { countryOfZone, homeIn, storageKey, type Home } from '@prologue/core'
import { useSyncExternalStore } from 'react'
import { brand } from '../../../brand.config.ts'
import { whenForgotten } from './stored.ts'

const key = storageKey(brand.slug, __DEPLOY_ENV__, 'country')
let current: Home | null = null
const listeners = new Set<() => void>()

/** The country someone chose, or the one their device's clock is set to. Neither leaves the browser. */
export function currentHome(): Home {
  if (current) return current
  let saved: Home | null = null
  try { saved = homeIn(localStorage.getItem(key)) } catch { /* Storage is blocked, so the clock decides. */ }
  current = saved ?? countryOfZone(Intl.DateTimeFormat().resolvedOptions().timeZone) ?? 'other'
  return current
}
export function setHome(home: Home): void {
  current = home
  try { localStorage.setItem(key, home) } catch { /* It still holds until the page is left. */ }
  listeners.forEach((l) => l())
}
whenForgotten(() => { current = null; listeners.forEach((l) => l()) })
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }

/** Null while the page that was drawn beforehand starts, because it was drawn for nobody in particular. */
export const useHome = (): Home | null => useSyncExternalStore(subscribe, currentHome, () => null)

/** Countries by their name in a language, in that language's order. */
export function countryNames(language: string, list: readonly Home[]): [Home, string][] {
  const names = new Intl.DisplayNames(language, { type: 'region' })
  return list.filter((c) => c !== 'other').map((c): [Home, string] => [c, names.of(c.toUpperCase()) ?? c]).sort((a, b) => a[1].localeCompare(b[1], language))
}
