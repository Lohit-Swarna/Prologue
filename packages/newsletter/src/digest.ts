import { matchJob, type Home, type Seeker } from '@prologue/core'
import { sortTime, type FirstPage, type JobSummary } from '@prologue/jobs/types'
import { withIncluded } from '@prologue/skills/names'
import type { Choices } from './types.ts'

export const MOST_JOBS = 10
const FRESH = 30 * 24 * 60 * 60 * 1000
export interface Found { job: JobSummary; matching: string[] }

/** Jobs that fit by the same rules as on the site, latest first, without those sent before. */
export function pickJobs(choices: Choices, jobs: readonly JobSummary[], sent: readonly string[], now: number): Found[] {
  const profile: Seeker = { ...choices, role: null }
  const before = new Set(sent)
  // Himalayas allows its jobs on a site, and not in what a site passes on.
  return jobs.filter((j) => j.source !== 'himalayas' && !before.has(j.id) && now - Date.parse(sortTime(j)) < FRESH)
    .toSorted((a, b) => sortTime(b).localeCompare(sortTime(a)))
    .flatMap((job) => {
      const { fit, matching } = matchJob(profile, job, withIncluded)
      return fit !== 'low' && matching.length ? [{ job, matching }] : []
    }).slice(0, MOST_JOBS)
}
/** The jobs of an earlier try, in the same order. Some may be gone by now. */
export function samePick(choices: Choices, jobs: readonly JobSummary[], ids: readonly string[]): Found[] {
  const known = new Set(withIncluded(choices.skills))
  return ids.flatMap((id) => {
    const job = jobs.find((j) => j.id === id)
    return job ? [{ job, matching: job.skills.filter((s) => known.has(s)) }] : []
  })
}

/** Reads the same lists as the site: jobs in someone's country, and remote ones without a country limit. Each is read once. */
export async function jobReader(site: string, fetch: typeof globalThis.fetch): Promise<(home: Home) => Promise<JobSummary[]>> {
  const load = async (name: string): Promise<unknown> => {
    const response = await fetch(`${site}jobs/${name}.json`, { signal: AbortSignal.timeout(20_000) })
    if (!response.ok) throw new Error(`Jobs ${response.status}`)
    return response.json()
  }
  const { meta } = (await load('first')) as FirstPage
  const read = new Map<string, Promise<JobSummary[]>>()
  return (home) => {
    const name = meta.lists[home] ? home : 'other'
    let jobs = read.get(name)
    if (!jobs) {
      jobs = Promise.all(Array.from({ length: meta.lists[name]?.files ?? 0 }, (_, i) => load(`${name}-${i}`) as Promise<JobSummary[]>)).then((parts) => parts.flat())
      read.set(name, jobs)
    }
    return jobs
  }
}
