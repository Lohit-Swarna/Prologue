import { skills } from '@prologue/skills/names'
import { expect, it } from 'vitest'
import { suggestedSkills } from './suggested-skills.ts'

it('suggests only skills that exist', () => {
  const known = new Set(skills.map((s) => s.id))
  expect(Object.values(suggestedSkills).flat().filter((id) => !known.has(id))).toEqual([])
})
