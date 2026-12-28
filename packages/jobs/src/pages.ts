import { countries, drawnFor, notTooOld, type Country } from '@prologue/core'
import { dedupe, latestFirst, placed, withoutRepeats } from './normalise.ts'
import { DETAIL_SHARDS, shardOf, type FirstPage, type Job, type JobDetail, type JobList, type JobSummary, type SourceState } from './types.ts'

const FIRST = 25
const PER_FILE = 500

const summary = ({ url: _url, extract: _extract, ...rest }: Job): JobSummary => rest

/** Every file the site loads, by name. Empty when no source has ever worked. */
export function buildPages(states: SourceState[]): Record<string, unknown> {
  const updatedAt = states.map((s) => s.lastSuccess ?? '').sort().at(-1)
  if (!updatedAt) return {}
  const all = dedupe(withoutRepeats(states.flatMap((s) => s.jobs).map((j) => ('countries' in j ? j : placed(j)))))
  const jobs = notTooOld(all, Date.parse(updatedAt)).sort(latestFirst)
  const files: Record<string, unknown> = {}
  const lists: Record<string, JobList> = {}
  const write = (name: string, list: Job[], here: number) => {
    const count = Math.ceil(list.length / PER_FILE)
    for (let i = 0; i < count; i++) files[`${name}-${i}.json`] = list.slice(i * PER_FILE, (i + 1) * PER_FILE).map(summary)
    lists[name] = { count: list.length, files: count, here }
  }
  // Someone loads the jobs in their country, then those open to people anywhere, and nothing else.
  const open = jobs.filter((j) => j.open)
  const inCountry = (c: Country) => jobs.filter((j) => j.countries.includes(c))
  for (const c of countries) {
    const here = inCountry(c)
    if (here.length) write(c, [...here, ...open], here.length)
  }
  write('other', open, 0)
  write('all', jobs, jobs.length)
  const first = [...inCountry(drawnFor), ...open].slice(0, FIRST).map(summary)
  files['first.json'] = { meta: { updatedAt, lists, companies: states.filter((s) => s.jobs.length).length }, jobs: first } satisfies FirstPage
  const shards: Record<string, JobDetail>[] = Array.from({ length: DETAIL_SHARDS }, () => ({}))
  for (const { id, url, extract } of jobs) (shards[shardOf(id)] ??= {})[id] = { url, extract }
  shards.forEach((shard, i) => { files[`detail-${i}.json`] = shard })
  return files
}
