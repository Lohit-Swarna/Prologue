import { jobRole } from '@prologue/core'
import { adapters } from './adapters.ts'
import { normalise, placed } from './normalise.ts'
import type { Company, Job, RawJob, SourceState } from './types.ts'

export type FetchJson = (url: string) => Promise<unknown>
const empty: SourceState = { lastSuccess: null, failingSince: null, error: null, jobs: [] }

const MAX_PAGES = 60
const AT_ONCE = 3

/** Reads the descriptions a list leaves out. Only for tech jobs that are new or were posted again. */
async function withDetails(raw: RawJob[], company: Company, before: Map<string, Job>, fetchJson: FetchJson): Promise<(RawJob | Job)[]> {
  const { detail } = adapters[company.platform]
  if (!detail) return raw
  const wanted = raw.filter((r) => jobRole(r.title))
  const found: (RawJob | Job)[] = []
  const worker = async () => {
    for (let r = wanted.shift(); r; r = wanted.shift()) {
      const known = before.get(jobId(company, r))
      if (known && known.postedAt === r.postedAt) { found.push(placed(known, company.home)); continue }
      try {
        found.push({ ...r, ...detail.parse(await fetchJson(detail.url(company.board, r.sourceId))) })
      } catch (error) {
        // The job was closed after the list was read. Anything else fails the whole company, and keeps its last good jobs.
        if (!(error instanceof Error && error.message === 'HTTP 404')) throw error
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
  return found
}
const jobId = (company: Company, raw: RawJob) => `${company.platform}-${company.board}-${raw.sourceId}`

/** Reads one company. A failure keeps the last good jobs and records when the trouble began. */
export async function updateSource(company: Company, previous: SourceState | null, fetchJson: FetchJson, now: string): Promise<SourceState> {
  const before = previous ?? empty
  const adapter = adapters[company.platform]
  try {
    const raw: RawJob[] = []
    let url: string | null = adapter.url(company.board)
    for (let page = 0; url && page < MAX_PAGES; page++) {
      const body = await fetchJson(url)
      raw.push(...adapter.parse(body))
      url = adapter.next?.(company.board, body, url) ?? null
    }
    const known = new Map(before.jobs.map((j) => [j.id, j]))
    const jobs = (await withDetails([...new Map(raw.filter((r) => !r.expires || r.expires > now).map((r) => [r.sourceId, r])).values()], company, known, fetchJson)).flatMap((r) => {
      if ('id' in r) return [r]
      const job = normalise(r, company, known.get(jobId(company, r))?.firstSeen ?? now, now)
      return job ? [job] : []
    })
    return { lastSuccess: now, failingSince: null, error: null, jobs }
  } catch (error) {
    const message = error instanceof Error ? (error.message.split('\n')[0] ?? '') : 'Unknown error'
    return { ...before, jobs: before.jobs.map((j) => placed(j, company.home)), failingSince: before.failingSince ?? now, error: message.slice(0, 200) }
  }
}

const HOUR = 60 * 60 * 1000
/** Sources that ask not to be read often wait their turn, and only a few are read at a time. */
const SLOW_AT_ONCE = 3
export function dueNow(companies: Company[], stateOf: (company: Company) => SourceState | null, now: string): Company[] {
  const slow = companies.flatMap((company) => {
    const { every } = adapters[company.platform]
    return every ? [{ company, every, last: stateOf(company)?.lastSuccess ?? '' }] : []
  })
  const turn = slow.filter(({ every, last }) => !last || Date.parse(now) - Date.parse(last) >= every * HOUR)
    .sort((a, b) => a.last.localeCompare(b.last)).slice(0, SLOW_AT_ONCE).map(({ company }) => company)
  return companies.filter((c) => !adapters[c.platform].every || turn.includes(c))
}

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000
export const failingTooLong = (state: SourceState, now: string): boolean =>
  state.failingSince !== null && Date.parse(now) - Date.parse(state.failingSince) >= THREE_DAYS
