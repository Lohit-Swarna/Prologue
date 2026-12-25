import { adapters } from './adapters.ts'
import { normalise } from './normalise.ts'
import type { Company, SourceState } from './types.ts'

export type FetchJson = (url: string) => Promise<unknown>
const empty: SourceState = { lastSuccess: null, failingSince: null, error: null, jobs: [] }

/** Reads one company. A failure keeps the last good jobs and records when the trouble began. */
export async function updateSource(company: Company, previous: SourceState | null, fetchJson: FetchJson, now: string): Promise<SourceState> {
  const before = previous ?? empty
  const adapter = adapters[company.platform]
  try {
    const raw = adapter.parse(await fetchJson(adapter.url(company.board)))
    const seen = new Map(before.jobs.map((j) => [j.id, j.firstSeen]))
    const jobs = raw.flatMap((r) => {
      const id = `${company.platform}-${company.board}-${r.sourceId}`
      const job = normalise(r, company, seen.get(id) ?? now, now)
      return job ? [job] : []
    })
    return { lastSuccess: now, failingSince: null, error: null, jobs }
  } catch (error) {
    const message = error instanceof Error ? (error.message.split('\n')[0] ?? '') : 'Unknown error'
    return { ...before, failingSince: before.failingSince ?? now, error: message.slice(0, 200) }
  }
}

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000
export const failingTooLong = (state: SourceState, now: string): boolean =>
  state.failingSince !== null && Date.parse(now) - Date.parse(state.failingSince) >= THREE_DAYS
