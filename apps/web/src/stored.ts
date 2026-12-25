import { useSyncExternalStore } from 'react'
import { clearUnsaved, deleteEverything, noteUnsaved, readUnsaved, readValue, saveValue } from './storage.ts'

export interface Snapshot<T> { value: T; ready: boolean; saving: 'ok' | 'failed' }
export interface Stored<T> { use: () => Snapshot<T>; read: () => Promise<T>; update: (change: (value: T) => T) => Promise<void> }
const resets: (() => void)[] = []

/** A value kept in this browser. Every change is saved at once, and survives an immediate refresh. */
export function stored<T>(key: string, start: T, restore: (saved: unknown) => T): Stored<T> {
  const first: Snapshot<T> = { value: start, ready: false, saving: 'ok' }
  let current = first
  let loading: Promise<void> | null = null
  const listeners = new Set<() => void>()
  const set = (part: Partial<Snapshot<T>>) => { current = { ...current, ...part }; listeners.forEach((l) => l()) }
  const load = () => {
    loading ??= readValue(key).then(async (saved) => {
      const unsaved = readUnsaved(key)
      const found = unsaved ?? saved
      set(found ? { value: restore(found), ready: true } : { ready: true })
      if (unsaved) await saveValue(key, unsaved).then(() => clearUnsaved(key))
    }).catch(() => set({ ready: true, saving: 'failed' }))
    return loading
  }
  const subscribe = (listener: () => void) => { listeners.add(listener); void load(); return () => { listeners.delete(listener) } }
  resets.push(() => set({ value: start, ready: true, saving: 'ok' }))
  return {
    use: () => useSyncExternalStore(subscribe, () => current, () => first),
    read: async () => { await load(); return current.value },
    update: async (change) => {
      await load()
      const value = change(current.value)
      if (value === current.value) return
      noteUnsaved(key, value)
      set({ value })
      await saveValue(key, value).then(
        () => { if (current.value === value) { clearUnsaved(key); set({ saving: 'ok' }) } },
        () => set({ saving: 'failed' }))
    },
  }
}

/** For what is kept outside these stores. */
export const whenForgotten = (reset: () => void): void => { resets.push(reset) }

export async function forgetAll(): Promise<void> {
  await deleteEverything()
  resets.forEach((reset) => reset())
}
