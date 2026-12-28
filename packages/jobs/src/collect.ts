// Usage: node src/collect.ts <state folder>
// Reads every company in sources.yaml and updates one file per company. Prints the boards that have
// failed for three days as `failing=<list>` to $GITHUB_OUTPUT, so the workflow can open an issue.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { readSources } from './sources.ts'
import type { Company, SourceState } from './types.ts'
import { dueNow, failingTooLong, updateSource } from './update.ts'

const folder = process.argv[2]
if (!folder) throw new Error('Usage: node src/collect.ts <state folder>')
mkdirSync(folder, { recursive: true })

// SmartRecruiters allows 10 requests a second. Himalayas does not say, so it gets one. The others need only one per company.
const spacing: Record<string, number> = { 'api.smartrecruiters.com': 125, 'himalayas.app': 1000 }
const nextTurn: Record<string, number> = {}
async function takeTurn(url: string): Promise<void> {
  const { hostname } = new URL(url)
  const gap = spacing[hostname]
  if (!gap) return
  const wait = Math.max(0, (nextTurn[hostname] ?? 0) - Date.now())
  nextTurn[hostname] = Date.now() + wait + gap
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

const fileOf = (c: Company) => path.join(folder, `${c.platform}-${c.board}.json`)
const stateOf = (c: Company) => (existsSync(fileOf(c)) ? (JSON.parse(readFileSync(fileOf(c), 'utf8')) as SourceState) : null)
const queue = dueNow(companies, stateOf, now)
const asked = queue.length
const failing: string[] = []
let worked = 0
async function worker() {
  for (let company = queue.shift(); company; company = queue.shift()) {
    const state = await updateSource(company, stateOf(company), fetchJson, now)
    writeFileSync(fileOf(company), JSON.stringify(state))
    if (state.error) console.log(`${company.name}: ${state.error}. Kept ${state.jobs.length} jobs.`)
    else worked++
    if (failingTooLong(state, now)) failing.push(`${company.name} (${company.platform}: ${company.board}), since ${state.failingSince}`)
  }
}
await Promise.all(Array.from({ length: 4 }, worker))
console.log(`${worked} of ${asked} sources read.`)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `failing=${failing.sort().join(' | ')}\n`)
// Nothing worked: more likely our network than every source. Fail, so the old data stays published.
if (!worked) process.exit(1)
