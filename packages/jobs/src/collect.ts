// Usage: node src/collect.ts <state folder>
// Reads every company in sources.yaml and updates one file per company. Prints the boards that have
// failed for three days as `failing=<list>` to $GITHUB_OUTPUT, so the workflow can open an issue.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { readSources } from './sources.ts'
import type { SourceState } from './types.ts'
import { failingTooLong, updateSource } from './update.ts'

const folder = process.argv[2]
if (!folder) throw new Error('Usage: node src/collect.ts <state folder>')
mkdirSync(folder, { recursive: true })

// SmartRecruiters allows 10 requests a second. The others need only one per company.
const SPACING = 125
let nextTurn = 0
async function takeTurn(url: string): Promise<void> {
  if (new URL(url).hostname !== 'api.smartrecruiters.com') return
  const wait = Math.max(0, nextTurn - Date.now())
  nextTurn = Date.now() + wait + SPACING
  await new Promise((resolve) => setTimeout(resolve, wait))
}

async function fetchJson(url: string): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    await takeTurn(url)
    const response = await fetch(url, { headers: { 'user-agent': 'prologue-jobs' }, signal: AbortSignal.timeout(60_000) }).catch((e: unknown) => {
      if (attempt >= 3) throw e
      return null
    })
    if (response?.ok) return response.json()
    if (response && (attempt >= 3 || (response.status < 500 && response.status !== 429))) throw new Error(`HTTP ${response.status}`)
    await new Promise((resolve) => setTimeout(resolve, attempt * 2000))
  }
}

const now = new Date().toISOString()
const { companies } = readSources()
const wanted = new Set(companies.map((c) => `${c.platform}-${c.board}.json`))
for (const file of readdirSync(folder)) if (file.endsWith('.json') && !wanted.has(file)) rmSync(path.join(folder, file))

const queue = [...companies]
const failing: string[] = []
let worked = 0
async function worker() {
  for (let company = queue.shift(); company; company = queue.shift()) {
    const file = path.join(folder as string, `${company.platform}-${company.board}.json`)
    const previous = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as SourceState) : null
    const state = await updateSource(company, previous, fetchJson, now)
    writeFileSync(file, JSON.stringify(state))
    if (state.error) console.log(`${company.name}: ${state.error}. Kept ${state.jobs.length} jobs.`)
    else worked++
    if (failingTooLong(state, now)) failing.push(`${company.name} (${company.platform}: ${company.board}), since ${state.failingSince}`)
  }
}
await Promise.all(Array.from({ length: 4 }, worker))
console.log(`${worked} of ${companies.length} companies read.`)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `failing=${failing.sort().join(' | ')}\n`)
// Nothing worked: more likely our network than every source. Fail, so the old data stays published.
if (!worked) process.exit(1)
