import { inCity } from './filters.ts'
import { citiesIn, type City, type Country, type Home } from './countries.ts'
import { jobStages, type JobRole, type JobStage } from './job-kinds.ts'

export const personStages = ['student', 'intern', 'fresher', 'early', 'mid', 'senior', 'lead', 'switching', 'returning'] as const
export type PersonStage = (typeof personStages)[number]
export type TargetRole = Exclude<JobRole, 'other'>
export const targetRoles = ['frontend', 'backend', 'full-stack', 'mobile', 'data', 'ai-ml', 'devops', 'qa'] as const satisfies readonly TargetRole[]

export interface Profile { stage: PersonStage | null; role: TargetRole | null; skills: string[]; cities: City[]; remote: boolean }
/** A profile, and the country its owner looks for work in. */
export interface Seeker extends Profile { home: Home }
export const emptyProfile: Profile = { stage: null, role: null, skills: [], cities: [], remote: false }

/** Job stages that suit a person, and those one step away. Anything else does not fit. */
const suits: Record<PersonStage, { fit: JobStage[]; near: JobStage[] }> = {
  student: { fit: ['intern'], near: ['fresher'] },
  intern: { fit: ['intern', 'fresher'], near: ['early'] },
  fresher: { fit: ['fresher', 'intern'], near: ['early'] },
  early: { fit: ['early'], near: ['fresher', 'mid'] },
  mid: { fit: ['mid'], near: ['early', 'senior'] },
  senior: { fit: ['senior'], near: ['mid', 'lead'] },
  lead: { fit: ['lead', 'senior'], near: [] },
  switching: { fit: ['fresher', 'early'], near: ['intern', 'mid'] },
  returning: { fit: ['early', 'mid'], near: ['fresher', 'senior'] },
}
/** People new to the field. A job that names no stage usually wants experience they do not have. */
const starting: PersonStage[] = ['student', 'intern', 'fresher']

const related: Record<TargetRole, JobRole[]> = {
  frontend: ['full-stack'], backend: ['full-stack', 'devops'], 'full-stack': ['frontend', 'backend'], mobile: ['frontend'],
  data: ['ai-ml', 'backend'], 'ai-ml': ['data'], devops: ['backend'], qa: [],
}

export interface MatchableJob { places: string[]; countries: Country[]; /** Remote, with no country limit. */ open: boolean; remote: boolean; stage: JobStage | null; role: JobRole; skills: string[]; postedAt: string | null; firstSeen: string }
export type Fit = 'good' | 'possible' | 'low'
export interface Match {
  fit: Fit
  matching: string[]
  missing: string[]
  stage: 'fits' | 'near' | 'far' | 'unknown'
  place: boolean
  /** The kind of work they want, or one close to it. */
  role: boolean
  /** Only for sorting. It is never shown, because it means nothing by itself. */
  score: number
}

function placeSuits({ home, cities, remote }: Seeker, job: MatchableJob): boolean {
  const here = home !== 'other' && job.countries.includes(home)
  if (remote && job.remote && (here || job.open)) return true
  // Cities picked for another country wait until it is chosen again.
  const picked = citiesIn(home).filter((c) => cities.includes(c))
  if (!picked.length) return !remote && (here || job.open)
  return here && picked.some((city) => city === 'anywhere' || inCity(job.places, city))
}

/**
 * How well a job suits a person, and why. The same profile and job always give the same answer.
 * `implied` adds skills that others include, so someone who knows React is not told they lack JavaScript.
 */
export function matchJob(profile: Seeker, job: MatchableJob, implied: (ids: string[]) => string[]): Match {
  const known = new Set(implied(profile.skills))
  const matching = job.skills.filter((s) => known.has(s))
  const missing = job.skills.filter((s) => !known.has(s))
  const share = job.skills.length ? matching.length / job.skills.length : 0
  const suit = profile.stage && suits[profile.stage]
  const stage = !job.stage || !suit ? 'unknown' : suit.fit.includes(job.stage) ? 'fits' : suit.near.includes(job.stage) ? 'near' : 'far'
  const place = placeSuits(profile, job)
  const sameRole = !profile.role || job.role === profile.role
  const roleSuits = sameRole || job.role === 'other' || (profile.role !== null && related[profile.role].includes(job.role))

  const enoughSkills = matching.length >= 3 || (matching.length >= 1 && share >= 0.4)
  const someSkills = matching.length > 0 || (!job.skills.length && sameRole && profile.role !== null)
  const unknownIsRisky = stage === 'unknown' && profile.stage !== null && starting.includes(profile.stage)
  let fit: Fit = 'low'
  if (place && roleSuits && stage !== 'far' && someSkills && !unknownIsRisky) fit = stage === 'fits' && enoughSkills ? 'good' : 'possible'
  const score = (stage === 'fits' ? 60 : stage === 'near' ? 20 : 0) + (sameRole ? 40 : 0) + Math.round(share * 60) + Math.min(matching.length, 8) * 5
  return { fit, matching, missing, stage, place, role: roleSuits, score }
}

const newestFirst = <J extends MatchableJob>(jobs: J[]): J[] => {
  const time = (j: J) => j.postedAt ?? j.firstSeen
  return jobs.toSorted((a, b) => time(b).localeCompare(time(a)))
}
/** How far a job's stage is from the ones that suit a person. A job that names none is a little way off. */
function stagesAway(profile: Profile, job: MatchableJob): number {
  if (!job.stage || !profile.stage) return 1.5
  const at = jobStages.indexOf(job.stage)
  return Math.min(...suits[profile.stage].fit.map((s) => Math.abs(jobStages.indexOf(s) - at)))
}
/** An internship is never near to someone experienced, even when nothing else is there. */
const tooJunior = (profile: Profile, job: MatchableJob) =>
  (job.stage === 'intern' || job.stage === 'fresher') && !!profile.stage && Math.min(...suits[profile.stage].fit.map((s) => jobStages.indexOf(s))) > jobStages.indexOf('early')

/**
 * A person's jobs, newest first in each group. When none fits, `nearest` holds a few that come closest:
 * their kind of work, in a place they chose, at the nearest career stage.
 */
export function jobsFor<J extends MatchableJob>(profile: Profile, jobs: J[], match: (job: J) => Match): { good: J[]; possible: J[]; nearest: J[] } {
  const good = newestFirst(jobs.filter((j) => match(j).fit === 'good'))
  const possible = newestFirst(jobs.filter((j) => match(j).fit === 'possible'))
  const nearest = good.length + possible.length ? [] : newestFirst(jobs.filter((j) => match(j).place && match(j).role && !tooJunior(profile, j)))
    .sort((a, b) => stagesAway(profile, a) - stagesAway(profile, b) || match(b).matching.length - match(a).matching.length).slice(0, NEAREST)
  return { good, possible, nearest }
}
const NEAREST = 5
