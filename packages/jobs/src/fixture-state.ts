// Usage: node src/fixture-state.ts <state folder>
// Builds job state from the recorded responses, at a fixed time, so browser tests never depend on live data.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Company, Platform } from './types.ts'
import { updateSource } from './update.ts'

const folder = process.argv[2]
if (!folder) throw new Error('Usage: node src/fixture-state.ts <state folder>')
mkdirSync(folder, { recursive: true })
const companies: Partial<Record<Platform, string>> = { greenhouse: 'Druva', lever: 'CRED', ashby: 'OpenAI' }
for (const [platform, name] of Object.entries({ ...companies, himalayas: 'Himalayas' }) as [Platform, string][]) {
  const company: Company = { name, platform, board: 'fixture', home: platform === 'himalayas' ? 'in' : undefined }
  const body: unknown = JSON.parse(readFileSync(new URL(`../fixtures/${platform}.json`, import.meta.url), 'utf8'))
  const state = await updateSource(company, null, async (url) => (/page=[^1]|Entry/.test(url) && platform === 'himalayas' ? { jobs: [] } : body), '2026-12-25T15:00:00.000Z')
  if (state.error) throw new Error(state.error)
  writeFileSync(path.join(folder, `${platform}-fixture.json`), JSON.stringify(state))
}
