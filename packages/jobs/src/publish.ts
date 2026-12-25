// Usage: node src/publish.ts <state folder> <output folder>
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { buildPages } from './pages.ts'
import type { SourceState } from './types.ts'

const [state, out] = process.argv.slice(2)
if (!out) throw new Error('Usage: node src/publish.ts <state folder> <output folder>')
rmSync(out, { recursive: true, force: true })
const files = state && existsSync(state) ? readdirSync(state).filter((f) => f.endsWith('.json')) : []
const pages = buildPages(files.map((f) => JSON.parse(readFileSync(path.join(state as string, f), 'utf8')) as SourceState))
mkdirSync(out, { recursive: true })
for (const [name, body] of Object.entries(pages)) writeFileSync(path.join(out, name), JSON.stringify(body))
console.log(`Published ${Object.keys(pages).length} job files from ${files.length} sources.`)
