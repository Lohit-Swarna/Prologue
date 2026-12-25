import { jobStages, type JobStage } from './job-facts.ts'

export const places = ['default', 'india', 'remote', 'anywhere'] as const
export type Place = (typeof places)[number]
export const dayChoices = [1, 7, 30] as const

export interface Filters { query: string; skills: string[]; stages: JobStage[]; place: Place; pay: boolean; days: number | null }
export const noFilters: Filters = { query: '', skills: [], stages: [], place: 'default', pay: false, days: null }

export interface FilterableJob {
  title: string; company: string; places: string[]; skills: string[]; stage: JobStage | null
  india: boolean; remote: boolean; pay: string | null; postedAt: string | null; firstSeen: string
}

const list = (value: string | null) => (value ?? '').split(',').filter(Boolean)

/** Reads filters from an address. Anything unknown is ignored, because people edit and share addresses. */
export function readFilters(params: URLSearchParams): Filters {
  const place = places.find((p) => p === params.get('place')) ?? 'default'
  const days = dayChoices.find((d) => String(d) === params.get('days')) ?? null
  return {
    query: (params.get('q') ?? '').slice(0, 80),
    skills: list(params.get('skills')).filter((s) => /^[a-z0-9-]{1,30}$/.test(s)).slice(0, 10),
    stages: jobStages.filter((s) => list(params.get('stage')).includes(s)),
    place, pay: params.get('pay') === '1', days,
  }
}

export function writeFilters(f: Filters): URLSearchParams {
  const params = new URLSearchParams()
  if (f.query.trim()) params.set('q', f.query)
  if (f.skills.length) params.set('skills', f.skills.join(','))
  if (f.stages.length) params.set('stage', f.stages.join(','))
  if (f.place !== 'default') params.set('place', f.place)
  if (f.pay) params.set('pay', '1')
  if (f.days) params.set('days', String(f.days))
  return params
}

/** Keeps the order given. Several skills or stages mean any of them. */
export function filterJobs<J extends FilterableJob>(jobs: J[], f: Filters, now: number, skillName: (id: string) => string): J[] {
  const words = f.query.toLowerCase().split(/[\s,]+/).filter(Boolean)
  const since = f.days ? new Date(now - f.days * 86_400_000).toISOString() : ''
  return jobs.filter((j) => {
    if (f.place === 'india' && !j.india) return false
    if (f.place === 'remote' && !j.remote) return false
    if (f.stages.length && (!j.stage || !f.stages.includes(j.stage))) return false
    if (f.skills.length && !f.skills.some((s) => j.skills.includes(s))) return false
    if (f.pay && !j.pay) return false
    if (since && (j.postedAt ?? j.firstSeen) < since) return false
    if (!words.length) return true
    const text = [j.title, j.company, ...j.places, ...j.skills.map(skillName)].join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  })
}

export type FilterName = keyof Filters

/** When nothing matches: the one filter whose removal brings back the most jobs, or null. */
export function filterToRelax<J extends FilterableJob>(jobs: J[], f: Filters, now: number, skillName: (id: string) => string): { name: FilterName; count: number } | null {
  let best: { name: FilterName; count: number } | null = null
  for (const name of Object.keys(noFilters) as FilterName[]) {
    const count = filterJobs(jobs, { ...f, [name]: noFilters[name] }, now, skillName).length
    if (count > (best?.count ?? 0)) best = { name, count }
  }
  return best
}
