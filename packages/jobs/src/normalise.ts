import { jobPlace, jobRole, jobStage, type Country } from '@prologue/core'
import { findJobSkills } from '@prologue/skills'
import { extractFrom } from './text.ts'
import { sortTime, type Company, type Job, type RawJob } from './types.ts'

/** A published job, or null when it is not a tech role. */
export function normalise(raw: RawJob, company: Company, firstSeen: string, now: string): Job | null {
  const title = raw.title.replace(/\s+/g, ' ').trim()
  const role = jobRole(title)
  if (!role) return null
  const place = jobPlace(raw.locations, raw.remote, company.home)
  return {
    id: `${company.platform}-${company.board}-${raw.sourceId}`,
    title, company: company.name, places: raw.locations.slice(0, 6),
    countries: place.countries, remote: place.remote, open: place.open,
    stage: jobStage(title, raw.text), role, skills: findJobSkills(title, raw.text, company.name).slice(0, 20), pay: raw.pay,
    // A date in the future is a mistake at the source.
    postedAt: raw.postedAt && raw.postedAt <= now ? raw.postedAt : null,
    firstSeen, source: company.platform, url: raw.url, extract: extractFrom(raw.text),
  }
}

/** Where a saved job is, by today's rules. Jobs saved before there were countries do not say. */
export const placed = (job: Job, home?: Country): Job => ({ ...job, ...jobPlace(job.places, job.remote, home) })

/** One entry per company, title and set of places. The earliest is kept, so a repost does not look new. */
export function dedupe(jobs: Job[]): Job[] {
  const kept = new Map<string, Job>()
  for (const job of jobs) {
    const key = [job.company, job.title.replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim(), [...job.places].sort().join(';')].join('|').toLowerCase()
    const other = kept.get(key)
    if (!other || sortTime(job) < sortTime(other)) kept.set(key, job)
  }
  return [...kept.values()]
}

export const latestFirst = (a: Job, b: Job): number =>
  sortTime(b).localeCompare(sortTime(a)) || a.id.localeCompare(b.id)
