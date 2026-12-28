import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { z } from 'zod'
import { countries } from '@prologue/core'

const date = z.string().regex(/^\d{4}-\d\d-\d\d$/)
const platform = z.enum(['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'himalayas'])
const schema = z.object({
  platforms: z.partialRecord(platform, z.object({ terms: z.url(), termsChecked: date })),
  companies: z.array(z.object({ name: z.string().min(1), platform, board: z.string().regex(/^[\w.-]+$/), checked: date, home: z.enum(countries).optional() })),
})

export function readSources(file = new URL('../sources.yaml', import.meta.url)) {
  const sources = schema.parse(parse(readFileSync(file, 'utf8')))
  const keys = sources.companies.map((c) => `${c.platform}-${c.board}`)
  const repeated = keys.find((k, i) => keys.indexOf(k) !== i)
  if (repeated) throw new Error(`sources.yaml lists ${repeated} twice`)
  return sources
}
