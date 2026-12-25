import { expect, it } from 'vitest'
import { measure, readLabelled } from './labelled.ts'

it('reads skills and career stage from 200 labelled jobs', () => {
  const jobs = readLabelled()
  expect(jobs).toHaveLength(200)
  const { skills, stage, mistakes } = measure(jobs)
  const show = (n: number) => `${(n * 100).toFixed(1)}%`
  console.log(`Skills: precision ${show(skills.precision)}, recall ${show(skills.recall)}. Stage: precision ${show(stage.precision)}, recall ${show(stage.recall)}.`)
  // A little below the measured scores, so a real drop fails.
  expect(Math.min(skills.precision, skills.recall), mistakes.join('\n')).toBeGreaterThan(0.97)
  expect(Math.min(stage.precision, stage.recall), mistakes.join('\n')).toBeGreaterThan(0.96)
})
