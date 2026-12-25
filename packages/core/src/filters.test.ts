import { expect, it } from 'vitest'
import { filterJobs, filtersToRelax, noFilters, readFilters, writeFilters, type FilterableJob, type Filters } from './index.ts'

const now = Date.parse('2026-12-25T12:00:00Z')
const job = (over: Partial<FilterableJob>): FilterableJob => ({ title: 'Engineer', company: 'Acme', places: ['Pune'], skills: ['react'], stage: 'mid', india: true, remote: false, pay: null, postedAt: '2026-12-25T10:00:00.000Z', firstSeen: '2026-12-25T10:00:00.000Z', ...over })
const name = (id: string) => (id === 'nodejs' ? 'Node.js' : id)
const count = (jobs: FilterableJob[], f: Partial<Filters>) => filterJobs(jobs, { ...noFilters, ...f }, now, name).length

it('filters by each field', () => {
  const jobs = [job({}), job({ india: false, remote: true, stage: null, pay: '₹1', skills: ['nodejs'], places: ['Remote'], postedAt: null, firstSeen: '2026-12-01T00:00:00.000Z' })]
  expect(count(jobs, {})).toBe(2)
  for (const f of [{ place: 'india' }, { place: 'remote' }, { stages: ['mid'] }, { skills: ['react'] }, { pay: true }, { days: 7 }, { query: 'pune acme' }, { query: 'NODE.JS' }] satisfies Partial<Filters>[])
    expect(count(jobs, f), JSON.stringify(f)).toBe(1)
  expect(count(jobs, { query: 'pune node' })).toBe(0)
})

it('keeps the order it is given', () => {
  expect(filterJobs([job({ title: 'B' }), job({ title: 'A' })], noFilters, now, name).map((j) => j.title)).toEqual(['B', 'A'])
})

it('round-trips through an address, and ignores nonsense', () => {
  const f: Filters = { query: 'pune', skills: ['react', 'go'], stages: ['intern'], place: 'remote', pay: true, days: 7 }
  expect(readFilters(writeFilters(f))).toEqual(f)
  expect(writeFilters(noFilters).size).toBe(0)
  expect(readFilters(new URLSearchParams('place=mars&days=4&stage=king&skills=<b>,react&pay=no'))).toEqual({ ...noFilters, skills: ['react'] })
})

it('suggests the filter that brings back the most jobs', () => {
  const jobs = [job({}), job({}), job({ pay: '₹1', stage: 'lead' })]
  expect(filtersToRelax(jobs, { ...noFilters, pay: true, stages: ['mid'] }, now, name)).toEqual({ names: ['pay'], count: 2 })
  expect(filtersToRelax([], { ...noFilters, pay: true }, now, name)).toBeNull()
})

it('suggests two filters when dropping one is not enough', () => {
  const f: Filters = { ...noFilters, query: 'pune', pay: true, stages: ['early'] }
  expect(filtersToRelax([job({}), job({})], f, now, name)).toEqual({ names: ['stages', 'pay'], count: 2 })
})

it('finds a city by its old or new name', () => {
  const jobs = [job({ places: ['Bangalore'] }), job({ places: ['Bengaluru, India'] }), job({})]
  for (const query of ['Bengaluru', 'bangalore', 'react bangalore']) expect(count(jobs, { query }), query).toBe(2)
})
