// Usage: node src/fixture-state.ts <state folder>
// Builds job state from the recorded responses, at a fixed time, so browser tests never depend on live data.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { latestFirst } from './normalise.ts'
import type { Company, Platform, SourceState } from './types.ts'
import { updateSource } from './update.ts'

const folder = process.argv[2]
if (!folder) throw new Error('Usage: node src/fixture-state.ts <state folder>')
mkdirSync(folder, { recursive: true })
const now = Date.parse('2026-12-25T15:00:00.000Z')
const states: [string, SourceState][] = []
const companies: Partial<Record<Platform, string>> = { greenhouse: 'Druva', lever: 'CRED', ashby: 'OpenAI' }
for (const [platform, name] of Object.entries({ ...companies, himalayas: 'Himalayas' }) as [Platform, string][]) {
  const company: Company = { name, platform, board: 'fixture', home: platform === 'himalayas' ? 'in' : undefined }
  const body: unknown = JSON.parse(readFileSync(new URL(`../fixtures/${platform}.json`, import.meta.url), 'utf8'))
  const state = await updateSource(company, null, async (url) => (/page=[^1]|Entry/.test(url) && platform === 'himalayas' ? { jobs: [] } : body), new Date(now).toISOString())
  if (state.error) throw new Error(state.error)
  states.push([platform, state])
}
// The site leaves out jobs over two weeks old. So these keep their order, and are spread over the last twelve days.
const jobs = states.flatMap(([, s]) => s.jobs).sort(latestFirst)
jobs.forEach((job, i) => { job.postedAt = new Date(now - (2 + i * 22) * 3_600_000).toISOString() })
if (jobs.length > 14) throw new Error('Too many recorded jobs to spread over twelve days')
for (const [platform, state] of states) writeFileSync(path.join(folder, `${platform}-fixture.json`), JSON.stringify(state))
