import { expect, it } from 'vitest'
import { canMatch, emptyProfile, newSetup, restoreSetup, setup, type Setup, type SetupEvent } from './index.ts'

const run = (...events: SetupEvent[]) => events.reduce<Setup>(setup, newSetup)
const facts = { stage: 'student', role: null, skills: [{ id: 'react', from: ['project'] }], cities: ['pune'] } as const
const read: SetupEvent = { type: 'cvRead', name: 'cv.pdf', facts: { ...facts, skills: [{ id: 'react', from: ['project'] }], cities: ['pune'] } }

it('asks one thing at a time', () => {
  const steps: string[] = []
  let state = run({ type: 'typeInstead' })
  for (let i = 0; i < 6; i++) { steps.push(state.step); state = setup(state, { type: 'next' }) }
  expect(steps).toEqual(['stage', 'role', 'skills', 'places', 'ready', 'ready'])
  expect(setup(newSetup, { type: 'next' })).toBe(newSetup)
})

it('fills the profile from a CV, and keeps what the person chose', () => {
  const state = run({ type: 'edit', change: { role: 'frontend', skills: ['go'], cities: ['mumbai'] } }, { type: 'chooseCv' }, read)
  expect(state).toMatchObject({ step: 'stage', profile: { stage: 'student', role: 'frontend', skills: ['react', 'go'], cities: ['mumbai'] }, cv: { name: 'cv.pdf', from: { react: ['project'] } } })
  expect(run({ type: 'chooseCv' }, read).profile.cities).toEqual(['pune'])
})

it('ignores a CV that finishes reading after the person moved on', () => {
  const state = run({ type: 'chooseCv' }, { type: 'typeInstead' })
  expect(setup(state, read)).toBe(state)
  expect(setup(state, { type: 'cvFailed', problem: 'empty' })).toBe(state)
})

it('offers a way on after a problem', () => {
  const state = run({ type: 'chooseCv' }, { type: 'cvFailed', problem: 'scanned' })
  expect(state).toMatchObject({ step: 'problem', problem: 'scanned' })
  expect(setup(state, { type: 'typeInstead' })).toMatchObject({ step: 'stage', problem: null })
  expect(restoreSetup(state)).toEqual(state)
  expect(setup(state, { type: 'goTo', step: 'start' })).toMatchObject({ step: 'start', problem: null })
})

it('restores a saved set-up, and survives nonsense', () => {
  const state = run({ type: 'typeInstead' }, { type: 'edit', change: { stage: 'mid' } })
  expect(restoreSetup(structuredClone(state))).toEqual(state)
  expect(restoreSetup({ ...state, step: 'reading' }).step).toBe('start')
  expect(restoreSetup({ ...state, step: 'x' }).step).toBe('start')
  for (const bad of [null, 'x', {}, undefined, { step: 'stage' }]) expect(restoreSetup(bad)).toMatchObject({ profile: emptyProfile, cv: null })
  expect(restoreSetup({ step: 'problem', profile: { stage: 'boss', skills: ['go', 5, 'go'], cities: ['pune', 'x'] }, cv: { name: 'a.pdf', from: { go: ['work', 'x'] } } }))
    .toEqual({ step: 'start', problem: null, profile: { ...emptyProfile, skills: ['go'], cities: ['pune'] }, cv: { name: 'a.pdf', from: { go: ['work'] } } })
})

it('knows when there is enough to match', () => {
  expect(canMatch(emptyProfile)).toBe(false)
  expect(canMatch({ ...emptyProfile, stage: 'mid', skills: ['go'] })).toBe(true)
})
