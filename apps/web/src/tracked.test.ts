import { expect, it } from 'vitest'
import { readTracker } from './tracked.ts'

const job = { id: 'lever-a-1', title: 'Backend Engineer', company: 'Acme', places: ['Pune'], countries: ['in'], open: false, remote: false, stage: 'mid', role: 'backend', skills: ['go'], pay: null, postedAt: '2026-12-20T00:00:00.000Z', firstSeen: '2026-12-20T00:00:00.000Z', source: 'lever' }
const entry = { job, url: 'https://jobs.lever.co/a/1', state: 'applied', hidden: false, changed: '2026-12-21T00:00:00.000Z' }

it('keeps a good entry as it was', () => expect(readTracker({ 'lever-a-1': entry })).toEqual({ 'lever-a-1': entry }))

it('never keeps an address that could run code', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,x', ' javascript:alert(1)', 5]) expect(readTracker({ 'lever-a-1': { ...entry, url } })['lever-a-1']?.url).toBeNull()
})

it('reads jobs saved when there was only one country', () => {
  const { countries: _c, open: _o, ...old } = job
  expect(readTracker({ 'lever-a-1': { ...entry, job: { ...old, india: true } } })).toEqual({ 'lever-a-1': entry })
})

it('leaves out what is not a tracked job', () => {
  for (const bad of [null, 'x', [], { x: 1 }, { 'lever-a-1': { ...entry, job: { ...job, title: 3 } } }, { other: entry }, { 'lever-a-1': { ...entry, state: 'x' } }]) expect(readTracker(bad)).toEqual({})
})

it('repairs damaged facts', () => {
  const found = readTracker({ 'lever-a-1': { ...entry, job: { ...job, stage: 'x', skills: 'go', places: [1, 'Pune'], postedAt: 'never' } } })['lever-a-1']
  expect(found?.job).toMatchObject({ stage: null, skills: [], places: ['Pune'], postedAt: null })
})
