import { jobPlace, jobRole, jobStage, type Country } from '@prologue/core'
import { findJobSkills } from '@prologue/skills'
import { extractFrom } from './text.ts'
import { sortTime, type Company, type Job, type RawJob } from './types.ts'

const MANY = 6
const countryName = (home: Country | undefined) => (home && new Intl.DisplayNames('en', { type: 'region' }).of(home.toUpperCase())) ?? 'Remote'

/** A published job, or null when it is not a tech role. */
export function normalise(raw: RawJob, company: Company, firstSeen: string, now: string): Job | null {
  const title = raw.title.replace(/\s+/g, ' ').trim()
  const role = jobRole(title)
  if (!role) return null
  // From a list of many companies, a job that names no country is open to all, not only where it was found.
  const place = jobPlace(raw.locations, raw.remote, raw.company ? null : company.home)
  const hiring = raw.company ?? company.name
  // Some remote jobs name a hundred countries. The one they were found for is enough.
  const places = raw.company && raw.locations.length > MANY ? [countryName(company.home)] : raw.locations.slice(0, MANY)
  return {
    id: `${company.platform}-${company.board}-${raw.sourceId}`,
    title, company: hiring, places,
    countries: place.countries, remote: place.remote, open: place.open,
    stage: raw.level === 'intern' ? 'intern' : jobStage(title, raw.text) ?? (raw.level ? 'fresher' : null), role, skills: findJobSkills(title, raw.text, hiring).slice(0, 20), pay: raw.pay,
    // A date in the future is a mistake at the source.
    postedAt: raw.postedAt && raw.postedAt <= now ? raw.postedAt : null,
    firstSeen, source: company.platform, url: raw.url, extract: extractFrom(raw.text),
  }
}

/** Where a saved job is, by today's rules. Jobs saved before there were countries do not say. */
export const placed = (job: Job, home?: Country): Job => ({ ...job, ...jobPlace(job.places, job.remote, home) })

/** Leaves out jobs from a list of many companies when the company's own board is read too. */
export function withoutRepeats(jobs: Job[]): Job[] {
  const direct = new Set(jobs.filter((j) => j.source !== 'himalayas').map((j) => j.company.toLowerCase()))
  return jobs.filter((j) => j.source !== 'himalayas' || !direct.has(j.company.toLowerCase()))
}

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
