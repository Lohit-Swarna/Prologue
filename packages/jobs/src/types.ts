import type { Country, JobRole, JobStage } from '@prologue/core'

export type Platform = 'greenhouse' | 'lever' | 'ashby' | 'smartrecruiters' | 'himalayas'
export interface Company { name: string; platform: Platform; board: string; /** For jobs that name no place, when a company hires in one country. */ home?: Country | undefined }

/** What an adapter reads from a source, before any of our own judgement. */
export interface RawJob {
  sourceId: string
  /** Who is hiring, from a source that lists many companies. */
  company?: string
  /** What the source says about career stage, where it does. */
  level?: 'intern' | 'starting'
  /** ISO time after which it must not be shown. */
  expires?: string | null
  title: string
  locations: string[]
  remote: boolean
  /** The description as plain text. Used to find facts, never published whole. */
  text: string
  url: string
  /** ISO time from the source, or null if it gives none. */
  postedAt: string | null
  pay: string | null
}

/** Turns one source's response into raw jobs. Throws if the response is not what was expected. */
export interface JobSource {
  url(board: string): string
  parse(body: unknown): RawJob[]
  /** The next page of a list that comes in pages, or null after the last. */
  next?(board: string, body: unknown, url: string): string | null
  /** Hours between readings, for a source that asks not to be read often. */
  every?: number
  /** For a source whose list has no descriptions: where one job's is, and how to read it. */
  detail?: { url(board: string, sourceId: string): string; parse(body: unknown): Pick<RawJob, 'text' | 'url'> }
}

/** A job in the list. Short, because the browser loads every one. */
export interface JobSummary {
  id: string
  title: string
  company: string
  places: string[]
  countries: Country[]
  remote: boolean
  /** Remote, with no country limit. */
  open: boolean
  stage: JobStage | null
  role: JobRole
  skills: string[]
  pay: string | null
  /** The source's date, or null when it gives none. Then show "Found", not "Posted". */
  postedAt: string | null
  firstSeen: string
  source: Platform
}

export interface Job extends JobSummary {
  url: string
  extract: string
}

export interface SourceState { lastSuccess: string | null; failingSince: string | null; error: string | null; jobs: Job[] }

/** A list, the number of files that hold it, and how many of its jobs are in the country itself. */
export interface JobList { count: number; files: number; here: number }
export interface JobsMeta {
  updatedAt: string
  /** By country, then "other" for everywhere else and "all". */
  lists: Partial<Record<string, JobList>>
  companies: number
}
export interface FirstPage { meta: JobsMeta; jobs: JobSummary[] }
export type JobDetail = Pick<Job, 'url' | 'extract'>
export const DETAIL_SHARDS = 64

/** The detail file that holds a job. */
export function shardOf(id: string): number {
  let hash = 0
  for (const c of id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
  return hash % DETAIL_SHARDS
}
/** Newest first by the source's date, or by first seen when it gives none. */
export const sortTime = (job: Pick<JobSummary, 'postedAt' | 'firstSeen'>): string => job.postedAt ?? job.firstSeen
