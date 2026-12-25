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

// Cities that job posts spell in more than one way. Either spelling finds both.
const sameCity: Record<string, string> = {
  bangalore: 'bengaluru', gurgaon: 'gurugram', bombay: 'mumbai', madras: 'chennai', calcutta: 'kolkata', trivandrum: 'thiruvananthapuram', cochin: 'kochi',
}
const cityPattern = new RegExp(`\\b(?:${Object.keys(sameCity).join('|')})\\b`, 'g')
const plain = (text: string) => text.toLowerCase().replace(cityPattern, (city) => sameCity[city] ?? city)

const cityWords: Record<string, RegExp> = { 'delhi-ncr': /\b(?:delhi|ncr|gurugram|noida|faridabad|ghaziabad)\b/ }
/** Whether any of the places is in a city, by any of its names. */
export const inCity = (places: string[], city: string): boolean =>
  places.some((p) => (cityWords[city] ?? new RegExp(`\\b${city}\\b`)).test(plain(p)))

/** Keeps the order given. Several skills or stages mean any of them. */
export function filterJobs<J extends FilterableJob>(jobs: J[], f: Filters, now: number, skillName: (id: string) => string): J[] {
  const words = plain(f.query).split(/[\s,]+/).filter(Boolean)
  const since = f.days ? new Date(now - f.days * 86_400_000).toISOString() : ''
  return jobs.filter((j) => {
    if (f.place === 'india' && !j.india) return false
    if (f.place === 'remote' && !j.remote) return false
    if (f.stages.length && (!j.stage || !f.stages.includes(j.stage))) return false
    if (f.skills.length && !f.skills.some((s) => j.skills.includes(s))) return false
    if (f.pay && !j.pay) return false
    if (since && (j.postedAt ?? j.firstSeen) < since) return false
    if (!words.length) return true
    const text = plain([j.title, j.company, ...j.places, ...j.skills.map(skillName)].join(' '))
    return words.every((w) => text.includes(w))
  })
}

export type FilterName = keyof Filters

/**
 * When nothing matches: the fewest filters to drop that bring jobs back, and how many. Among equally
 * few, the ones that bring back the most. Null when there are no jobs at all.
 */
export function filtersToRelax<J extends FilterableJob>(jobs: J[], f: Filters, now: number, skillName: (id: string) => string): { names: FilterName[]; count: number } | null {
  const active = (Object.keys(noFilters) as FilterName[]).filter((name) => JSON.stringify(f[name]) !== JSON.stringify(noFilters[name]))
  let sets: FilterName[][] = [[]]
  while (sets.length) {
    sets = sets.flatMap((names) => active.filter((name) => names.every((n) => active.indexOf(n) < active.indexOf(name))).map((name) => [...names, name]))
    let best: { names: FilterName[]; count: number } | null = null
    for (const names of sets) {
      const count = filterJobs(jobs, relaxed(f, names), now, skillName).length
      if (count > (best?.count ?? 0)) best = { names, count }
    }
    if (best) return best
  }
  return null
}
export const relaxed = (f: Filters, names: FilterName[]): Filters => ({ ...f, ...Object.fromEntries(names.map((name) => [name, noFilters[name]])) })
