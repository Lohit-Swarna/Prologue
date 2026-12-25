import { storageKey } from '@prologue/core'
import { brand } from '../../../brand.config.ts'

const database = storageKey(brand.slug, __DEPLOY_ENV__, 'data')
const visitKey = storageKey(brand.slug, __DEPLOY_ENV__, 'visit')

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('values')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Storage is blocked'))
  })
}
async function run<T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('values', mode)
      const request = use(transaction.objectStore('values'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error ?? new Error('Not saved'))
    })
  } finally {
    db.close()
  }
}
export const readValue = (key: string) => run<unknown>('readonly', (s) => s.get(key))
export const saveValue = (key: string, value: unknown) => run('readwrite', (s) => s.put(value, key))

/** Deletes everything this site keeps in the browser, in this environment only. */
export async function deleteEverything(): Promise<void> {
  await run('readwrite', (s) => s.clear())
  const prefix = storageKey(brand.slug, __DEPLOY_ENV__, 'x').slice(0, -1)
  for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key)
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
