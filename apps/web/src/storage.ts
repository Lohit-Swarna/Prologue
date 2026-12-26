import { storageKey } from '@prologue/core'
import { brand } from '../../../brand.config.ts'
import { speechCache } from './speech-cache.ts'

const database = storageKey(brand.slug, __DEPLOY_ENV__, 'data')
const unsavedKey = (key: string) => storageKey(brand.slug, __DEPLOY_ENV__, `unsaved-${key}`)
const visitKey = storageKey(brand.slug, __DEPLOY_ENV__, 'visit')

// One connection stays open, so a change starts saving at once. Opening one for each change left a
// moment in which a refresh lost it.
let connection: Promise<IDBDatabase> | null = null
function open(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(database, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('values')
    request.onsuccess = () => {
      const db = request.result
      const forget = () => { db.close(); connection = null }
      db.onclose = forget
      db.onversionchange = forget
      resolve(db)
    }
    request.onerror = () => reject(request.error ?? new Error('Storage is blocked'))
  }).catch((error: unknown) => { connection = null; throw error })
  return connection
}
async function run<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction('values', mode)
    const request = use(transaction.objectStore('values'))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error ?? new Error('Not saved'))
  })
}
export const readValue = (key: string) => run<unknown>('readonly', (s) => s.get(key))
export const saveValue = (key: string, value: unknown) => run('readwrite', (s) => s.put(value, key))

/**
 * A refresh can cut a database write short, but never a localStorage write. So a change is noted
 * there first, and the note goes once the database has it.
 */
export function noteUnsaved(key: string, value: unknown): void {
  try { localStorage.setItem(unsavedKey(key), JSON.stringify(value)) } catch { /* Full or blocked. The database write still runs. */ }
}
export function clearUnsaved(key: string): void {
  try { localStorage.removeItem(unsavedKey(key)) } catch { /* Blocked, so nothing was noted. */ }
}
export function readUnsaved(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(unsavedKey(key)) ?? 'null') } catch { return null }
}

/** Deletes everything this site keeps in the browser, in this environment only. */
export async function deleteEverything(): Promise<void> {
  await run('readwrite', (s) => s.clear())
  if ('caches' in window) await caches.delete(speechCache)
  const prefix = storageKey(brand.slug, __DEPLOY_ENV__, 'x').slice(0, -1)
  for (const store of [localStorage, sessionStorage]) for (const key of Object.keys(store)) if (key.startsWith(prefix)) store.removeItem(key)
}

const VISIT_GAP = 30 * 60 * 1000
/** When the last visit ended, or null on a first visit. A gap of 30 minutes starts a new visit. */
export function previousVisit(now: number): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(visitKey) ?? 'null') as { previous: string | null; latest: string } | null
    const fresh = !saved || now - Date.parse(saved.latest) > VISIT_GAP
    const previous = saved ? (fresh ? saved.latest : saved.previous) : null
    localStorage.setItem(visitKey, JSON.stringify({ previous, latest: new Date(now).toISOString() }))
    return previous
  } catch {
    return null
  }
}
