// Home page JavaScript, gzipped, must stay under the budget.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

const LIMIT = 120 * 1024
const site = path.resolve(import.meta.dirname, '../site')
const base = process.env.SITE_BASE ?? '/prologue/'
const html = readFileSync(path.join(site, 'index.html'), 'utf8')
const files = [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((m) => m[1].slice(base.length))
let total = 0
for (const f of new Set(files)) {
  const size = gzipSync(readFileSync(path.join(site, f))).length
  total += size
  console.log(`${(size / 1024).toFixed(1)} KB  ${f}`)
}
console.log(`${(total / 1024).toFixed(1)} KB of ${LIMIT / 1024} KB`)
if (!files.length || total > LIMIT) process.exit(1)
