import type { JobSummary } from '@prologue/jobs/types'
import { useSyncExternalStore } from 'react'
import { clearUnsaved, deleteEverything, noteUnsaved, readUnsaved, readValue, saveValue } from './storage.ts'

export const trackerStates = ['saved', 'applied', 'interviewing', 'offer', 'closed'] as const
export type TrackerState = (typeof trackerStates)[number]
/** The job is kept with its state, so it stays readable after the company takes it down. */
export interface Tracked { job: JobSummary; url: string | null; state: TrackerState | null; hidden: boolean; changed: string }
export type Tracker = Record<string, Tracked>
interface Snapshot { entries: Tracker; saving: 'ok' | 'failed' }

const start: Snapshot = { entries: {}, saving: 'ok' }
let current = start
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()
const set = (next: Snapshot) => { current = next; listeners.forEach((l) => l()) }

function load() {
  loading ??= readValue('tracker')
    .then(async (value) => {
      const unsaved = readUnsaved() as Tracker | null
      const entries = unsaved ?? (value as Tracker | undefined)
      if (entries) set({ ...current, entries })
      if (unsaved) await saveValue('tracker', unsaved).then(clearUnsaved)
    })
    .catch(() => set({ ...current, saving: 'failed' }))
}
export function useTracker(): Snapshot {
  return useSyncExternalStore((listener) => { listeners.add(listener); load(); return () => listeners.delete(listener) }, () => current, () => start)
}
export async function track(job: JobSummary, change: Partial<Pick<Tracked, 'state' | 'hidden' | 'url'>>): Promise<void> {
  load()
  await loading
  const before = current.entries[job.id] ?? { job, url: null, state: null, hidden: false, changed: '' }
  const next = { ...before, ...change, changed: new Date().toISOString() }
  const { [job.id]: _old, ...others } = current.entries
  const entries = next.state || next.hidden ? { ...others, [job.id]: next } : others
  noteUnsaved(entries)
  set({ ...current, entries })
  await saveValue('tracker', entries).then(() => { if (current.entries === entries) { clearUnsaved(); set({ entries, saving: 'ok' }) } }, () => set({ ...current, saving: 'failed' }))
}
export async function forgetAll(): Promise<void> {
  await deleteEverything()
  set(start)
}
