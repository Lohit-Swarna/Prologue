import { matchJob, type Profile } from '@prologue/core'
import { sortTime, type FirstPage, type JobSummary } from '@prologue/jobs/types'
import { withIncluded } from '@prologue/skills/names'
import type { Choices } from './types.ts'

export const MOST_JOBS = 10
const FRESH = 30 * 24 * 60 * 60 * 1000
export interface Found { job: JobSummary; matching: string[] }

/** Jobs that fit by the same rules as on the site, latest first, without those sent before. */
export function pickJobs(choices: Choices, jobs: readonly JobSummary[], sent: readonly string[], now: number): Found[] {
  const profile: Profile = { ...choices, role: null }
  const before = new Set(sent)
  return jobs.filter((j) => !before.has(j.id) && now - Date.parse(sortTime(j)) < FRESH)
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

/** The list the site shows by default: jobs in India, and remote ones without a country limit. */
export async function readJobs(site: string, fetch: typeof globalThis.fetch): Promise<JobSummary[]> {
  const load = async (name: string): Promise<unknown> => {
    const response = await fetch(`${site}jobs/${name}.json`, { signal: AbortSignal.timeout(20_000) })
    if (!response.ok) throw new Error(`Jobs ${response.status}`)
    return response.json()
  }
  const { meta } = (await load('first')) as FirstPage
  return (await Promise.all(Array.from({ length: meta.local.files }, (_, i) => load(`local-${i}`) as Promise<JobSummary[]>))).flat()
}
