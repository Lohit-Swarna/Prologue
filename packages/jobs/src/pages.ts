import { dedupe, latestFirst } from './normalise.ts'
import { DETAIL_SHARDS, shardOf, type FirstPage, type Job, type JobDetail, type JobsMeta, type JobSummary, type SourceState } from './types.ts'

const FIRST = 25
const PER_FILE = 500

const summary = ({ url: _url, extract: _extract, local: _local, ...rest }: Job): JobSummary => rest

/** Every file the site loads, by name. Empty when no source has ever worked. */
export function buildPages(states: SourceState[]): Record<string, unknown> {
  const updatedAt = states.map((s) => s.lastSuccess ?? '').sort().at(-1)
  if (!updatedAt) return {}
  const jobs = dedupe(states.flatMap((s) => s.jobs)).sort(latestFirst)
  const files: Record<string, unknown> = {}
  const write = (name: string, list: Job[]) => {
    let count = 0
    for (let i = 0; i < list.length; i += PER_FILE) files[`${name}-${count++}.json`] = list.slice(i, i + PER_FILE).map(summary)
    return { count: list.length, files: count }
  }
  const local = jobs.filter((j) => j.local)
  const meta: JobsMeta = {
    updatedAt,
    local: write('local', local),
    elsewhere: write('elsewhere', jobs.filter((j) => !j.local)),
    companies: states.filter((s) => s.jobs.length).length,
  }
  files['first.json'] = { meta, jobs: local.slice(0, FIRST).map(summary) } satisfies FirstPage
  const shards: Record<string, JobDetail>[] = Array.from({ length: DETAIL_SHARDS }, () => ({}))
  for (const { id, url, extract } of jobs) (shards[shardOf(id)] ??= {})[id] = { url, extract }
  shards.forEach((shard, i) => { files[`detail-${i}.json`] = shard })
  return files
}
