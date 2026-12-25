import { readFileSync } from 'node:fs'
import { jobRole, jobStage, type JobStage } from '@prologue/core'
import { findJobSkills } from '@prologue/skills'

export interface Labelled { title: string; company: string; text: string; tech: boolean; stage: JobStage | null; skills: string[] }
export const readLabelled = (): Labelled[] =>
  JSON.parse(readFileSync(new URL('../labelled/jobs.json', import.meta.url), 'utf8')) as Labelled[]

export interface Score { precision: number; recall: number; right: number; wrong: number; missed: number }
const score = (right: number, wrong: number, missed: number): Score =>
  ({ right, wrong, missed, precision: right / (right + wrong), recall: right / (right + missed) })

/** Compares what the site reads from each job with its label. */
export function measure(jobs: Labelled[]) {
  const mistakes: string[] = []
  const s = { right: 0, wrong: 0, missed: 0 }
  const t = { right: 0, wrong: 0, missed: 0 }
  for (const job of jobs) {
    const note = (what: string) => mistakes.push(`${job.title}: ${what}`)
    const found = findJobSkills(job.title, job.text, job.company)
    s.right += found.filter((f) => job.skills.includes(f)).length
    for (const f of found) if (!job.skills.includes(f)) { s.wrong++; note(`wrong skill ${f}`) }
    for (const f of job.skills) if (!found.includes(f)) { s.missed++; note(`missed skill ${f}`) }
    const stage = jobStage(job.title, job.text)
    if (stage && stage === job.stage) t.right++
    else {
      if (stage) t.wrong++
      if (job.stage) t.missed++
      if (stage !== job.stage) note(`stage ${stage ?? 'none'}, should be ${job.stage ?? 'none'}`)
    }
    if ((jobRole(job.title) !== null) !== job.tech) note(job.tech ? 'dropped, but it is a tech job' : 'kept, but it is not a tech job')
  }
  return { skills: score(s.right, s.wrong, s.missed), stage: score(t.right, t.wrong, t.missed), mistakes }
}
