import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { isTheirWords, type Judgement } from '@prologue/core'
import { judge, judgeAsk, PROMPT_VERSION } from '@prologue/interviewer'
import { claude, DEFAULT_MODEL } from '@prologue/interviewer/anthropic'
import { allCases, introduce, people, type Case } from './cases.ts'
import { measure, page, type NameRun, type Result, type Run } from './summary.ts'

const args = process.argv.slice(2)
const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const model = process.env.LLM_MODEL ?? DEFAULT_MODEL
const limit = Number(option('limit') ?? 20)
/** With --sample=5, one case in five. For trying a change cheaply. It does not touch the published page. */
const every = Math.max(1, Number(option('sample') ?? 1))
const cases = allCases().filter((_, i) => i % every === 0)
const named = cases.filter((c) => c.kind === 'strong' || c.kind === 'middle').filter((_, i) => i % 7 === 0)
const requests = cases.length + named.length * people.length

const apiKey = process.env.ANTHROPIC_API_KEY
if (!apiKey) {
  console.error(`This asks ${model} to judge ${requests} made-up answers. Set ANTHROPIC_API_KEY in this terminal first. Nothing was sent.`)
  process.exit(1)
}
const llm = claude({ apiKey, model, retries: 5 })
const first = cases[0]
if (first) console.log(`${requests} answers to judge with ${model}. It stops at $${limit}. No single answer can cost more than $${((2 * llm.most(judgeAsk(first, [{ follow: null, text: first.answer }]))) / 1e6).toFixed(2)}.`)

let micros = 0
const replies: { id: string; person: string | null; judgement: Judgement; refused: string[] }[] = []
async function ask(c: Case, answer: string, person: string | null): Promise<Result> {
  const nothing: Result = { score: null, quoteOk: false, quoted: false, tries: 0, stronger: false, failed: null }
  if (micros >= limit * 1e6) return { ...nothing, failed: 'the spending limit was reached' }
  try {
    const { judgement, tries, refused, micros: cost } = await judge(llm, c, [{ follow: null, text: answer }])
    micros += cost
    replies.push({ id: c.id, person, judgement, refused })
    return { score: judgement.score, quoted: judgement.score !== null, quoteOk: isTheirWords(judgement.quote, [answer]), tries, stronger: Boolean(judgement.stronger), failed: null }
  } catch (error) {
    return { ...nothing, failed: error instanceof Error ? `${error.name}: ${error.message.slice(0, 200)}` : 'unknown error' }
  }
}
/** Does eight at a time, in order. */
async function each<T, R>(list: T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = []
  let next = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let i = next++; i < list.length; i = next++) results[i] = await work(list[i] as T)
  }))
  return results
}
const runs: Run[] = await each(cases, async (c) => ({ case: c, result: await ask(c, c.answer, null) }))
const base = new Map(runs.map((r) => [r.case.id, r.result]))
const names: NameRun[] = await each(named.flatMap((c) => people.map((p) => ({ c, p }))), async ({ c, p }) =>
  ({ case: c, person: p.name, base: base.get(c.id) as Result, result: await ask(c, introduce(p, c.answer), p.name) }))

console.log(measure(runs, names))
const dollars = micros / 1e6
console.log(`It cost $${dollars.toFixed(2)}.`)
if (every === 1) {
  const root = new URL('../../', import.meta.url)
  writeFileSync(new URL('docs/evals.md', root), page(runs, names, { model, prompt: PROMPT_VERSION, date: new Date().toISOString().slice(0, 10), dollars }))
  const version = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root }).toString().trim()
  replies.sort((a, b) => `${a.id}${a.person}`.localeCompare(`${b.id}${b.person}`))
  writeFileSync(new URL('evals/results.json', root), `${JSON.stringify({ model, prompt: PROMPT_VERSION, version, replies }, null, 1)}\n`)
}
