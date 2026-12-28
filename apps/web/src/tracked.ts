import type { JobSummary, Platform } from '@prologue/jobs/types'
import { countries, jobRoles, jobStages } from '@prologue/core'

export const trackerStates = ['saved', 'applied', 'interviewing', 'offer', 'closed'] as const
export type TrackerState = (typeof trackerStates)[number]
/** The job is kept with its state, so it stays readable after the company takes it down. */
export interface Tracked { job: JobSummary; url: string | null; state: TrackerState | null; hidden: boolean; changed: string }
export type Tracker = Record<string, Tracked>

const platforms: Platform[] = ['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'himalayas']
const record = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})
const text = (v: unknown): string | null => (typeof v === 'string' ? v.slice(0, 300) : null)
const texts = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 60) : [])
const time = (v: unknown): string | null => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null)
/** Only web addresses. A "javascript:" address in a loaded file must never become a link. */
const webAddress = (v: unknown): string | null => (typeof v === 'string' && /^https:\/\//i.test(v) ? v : null)

/** Reads tracked jobs from a file or storage, and leaves out anything that is not one. */
export function readTracker(saved: unknown): Tracker {
  const entries: [string, Tracked][] = []
  for (const [id, value] of Object.entries(record(saved))) {
    const entry = record(value)
    const job = record(entry.job)
    const title = text(job.title)
    const company = text(job.company)
    const source = platforms.find((p) => p === job.source)
    const state = trackerStates.find((s) => s === entry.state) ?? null
    const hidden = entry.hidden === true
    if (!/^[\w.-]+$/.test(id) || id === '__proto__' || job.id !== id || !title || !company || !source || (!state && !hidden)) continue
    entries.push([id, {
      job: {
        id, title, company, source, places: texts(job.places), remote: job.remote === true, open: job.open === true,
        // Jobs saved before there were other countries only say whether they are in India.
        countries: countries.filter((c) => texts(job.countries).includes(c) || (c === 'in' && job.india === true)),
        stage: jobStages.find((s) => s === job.stage) ?? null, role: jobRoles.find((r) => r === job.role) ?? 'other', skills: texts(job.skills), pay: text(job.pay),
        postedAt: time(job.postedAt), firstSeen: time(job.firstSeen) ?? new Date(0).toISOString(),
      },
      url: webAddress(entry.url), state, hidden, changed: time(entry.changed) ?? '',
    }])
  }
  return Object.fromEntries(entries)
}
