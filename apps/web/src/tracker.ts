import type { JobSummary } from '@prologue/jobs/types'
import { stored } from './stored.ts'
import { readTracker, type Tracked, type Tracker } from './tracked.ts'

export const trackerStore = stored<Tracker>('tracker', {}, readTracker)
export function useTracker(): { entries: Tracker; saving: 'ok' | 'failed' } {
  const { value, saving } = trackerStore.use()
  return { entries: value, saving }
}
export const track = (job: JobSummary, change: Partial<Pick<Tracked, 'state' | 'hidden' | 'url'>>): Promise<void> =>
  trackerStore.update((entries) => {
    const before = entries[job.id] ?? { job, url: null, state: null, hidden: false, changed: '' }
    const next = { ...before, ...change, changed: new Date().toISOString() }
    const { [job.id]: _old, ...others } = entries
    return next.state || next.hidden ? { ...others, [job.id]: next } : others
  })
