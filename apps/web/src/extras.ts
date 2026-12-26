import { noExtras, readExtras, type Extras, type MailName, type Pass } from '@prologue/assistant'
import { storageKey } from '@prologue/core'
import { useSyncExternalStore } from 'react'
import { brand } from '../../../brand.config.ts'
import { stored, whenForgotten } from './stored.ts'

export const extrasStore = stored<Extras>('extras', noExtras, readExtras)
export const changeExtras = (change: (e: Extras) => Partial<Extras>): void => { void extrasStore.update((e) => ({ ...e, ...change(e) })) }

/** Keys and tokens. They stay in this tab and go when it closes, and are never part of a download. */
export interface Secrets { claude: string; servers: Record<string, string>; gmail: Pass | null; outlook: Pass | null }
const none: Secrets = { claude: '', servers: {}, gmail: null, outlook: null }
const key = storageKey(brand.slug, __DEPLOY_ENV__, 'secrets')
let current: Secrets | null = null
const listeners = new Set<() => void>()
export function secrets(): Secrets {
  if (!current) {
    current = none
    try { current = { ...none, ...(JSON.parse(sessionStorage.getItem(key) ?? '{}') as Partial<Secrets>) } } catch { /* Blocked. They last until the page is left. */ }
  }
  return current
}
export function changeSecrets(change: Partial<Secrets>): void {
  current = { ...secrets(), ...change }
  try { sessionStorage.setItem(key, JSON.stringify(current)) } catch { /* Blocked, as above. */ }
  listeners.forEach((l) => l())
}
whenForgotten(() => { current = none; listeners.forEach((l) => l()) })
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useSecrets = (): Secrets => useSyncExternalStore(subscribe, secrets, () => none)

export const signInIds: Record<MailName, string> = { gmail: __GOOGLE_CLIENT_ID__, outlook: __MICROSOFT_CLIENT_ID__ }
/** The token for reading mail, unless it has run out. */
export const mailToken = (name: MailName): string | null => { const pass = secrets()[name]; return pass && pass.until > Date.now() + 60_000 ? pass.token : null }
