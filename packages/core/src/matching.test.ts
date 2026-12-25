import { withIncluded } from '@prologue/skills/names'
import { describe, expect, it } from 'vitest'
import { byBestMatch, emptyProfile, matchJob, type MatchableJob, type Seeker } from './index.ts'

const job = (over: Partial<MatchableJob> = {}): MatchableJob => ({ places: ['Bangalore'], countries: ['in'], open: false, remote: false, stage: 'mid', role: 'backend', skills: ['java', 'sql', 'kafka'], postedAt: '2026-12-20T00:00:00.000Z', firstSeen: '2026-12-20T00:00:00.000Z', ...over })
const person = (over: Partial<Seeker> = {}): Seeker => ({ ...emptyProfile, home: 'in', stage: 'mid', role: 'backend', skills: ['java', 'postgresql'], ...over })
const fit = (p: Partial<Seeker>, j: Partial<MatchableJob>) => matchJob(person(p), job(j), withIncluded).fit

it('explains itself', () => {
  expect(matchJob(person(), job(), withIncluded)).toMatchObject({ fit: 'good', matching: ['java', 'sql'], missing: ['kafka'], stage: 'fits', place: true })
})

describe('career stage', () => {
  it('never offers a student a senior, or an unlabelled, job as a match', () => {
    for (const stage of ['early', 'mid', 'senior', 'lead', null] as const) expect(fit({ stage: 'student' }, { stage }), String(stage)).toBe('low')
    expect(fit({ stage: 'student' }, { stage: 'intern' })).toBe('good')
    expect(fit({ stage: 'student' }, { stage: 'fresher' })).toBe('possible')
  })
  it('does not offer a lead an internship', () => expect(fit({ stage: 'lead' }, { stage: 'intern' })).toBe('low'))
  it('calls a step up possible, not good', () => expect(fit({ stage: 'early' }, { stage: 'mid' })).toBe('possible'))
  it('says possible when the job names no stage', () => expect(fit({}, { stage: null })).toBe('possible'))
  it('works without a stage', () => expect(fit({ stage: null }, {})).toBe('possible'))
})

describe('role and skills', () => {
  it('accepts related roles only', () => {
    expect([fit({}, { role: 'full-stack' }), fit({}, { role: 'other' }), fit({}, { role: 'mobile' }), fit({ role: null }, { role: 'qa' })]).toEqual(['good', 'good', 'low', 'good'])
  })
  it('needs a skill in common', () => {
    expect(fit({ skills: ['figma'] }, {})).toBe('low')
    expect(fit({}, { skills: ['java', 'go', 'aws', 'redis'] })).toBe('possible')
    expect(fit({}, { skills: [] })).toBe('possible')
    expect(fit({ role: null }, { skills: [] })).toBe('low')
  })
})

describe('place', () => {
  it.each([
    [{ cities: ['bengaluru'] }, {}, true], [{ cities: ['pune'] }, {}, false], [{ cities: ['anywhere'] }, {}, true],
    [{ cities: ['delhi-ncr'] }, { places: ['Gurgaon, Haryana'] }, true],
    [{ remote: true }, {}, false], [{ remote: true }, { places: ['Remote'], countries: [], open: true, remote: true }, true],
    [{ remote: true }, { places: ['Remote - US'], countries: ['us'], remote: true }, false],
    [{ remote: true, cities: ['bengaluru'] }, {}, true], [{}, { countries: ['de'], places: ['Berlin'] }, false],
    [{ home: 'de' }, { countries: ['de'], places: ['Berlin'] }, true], [{ home: 'jp' }, {}, false], [{ home: 'jp', cities: ['tokyo'] }, { countries: ['jp'], places: ['東京都'] }, true],
    // Cities chosen for India do not hide jobs in Japan.
    [{ home: 'jp', cities: ['pune'] }, { countries: ['jp'], places: ['Osaka'] }, true],
    [{ home: 'other' }, {}, false], [{ home: 'other' }, { places: ['Remote'], countries: [], open: true, remote: true }, true],
  ] satisfies [Partial<Seeker>, Partial<MatchableJob>, boolean][])('%j %j: %s', (p, j, place) => {
    expect(matchJob(person(p), job(j), withIncluded).place).toBe(place)
    if (!place) expect(fit(p, j)).toBe('low')
  })
})

it('puts the best match first, then the newest, and leaves the original alone', () => {
  const old = job({ postedAt: null, firstSeen: '2026-12-01T00:00:00.000Z' })
  const jobs = [job({ stage: 'intern' }), old, job()]
  expect(byBestMatch(jobs, (j) => matchJob(person(), j, withIncluded), Date.parse('2026-12-25'))).toEqual([jobs[2], old, jobs[0]])
  expect(jobs[1]).toBe(old)
})

it('puts a recent good fit above a stronger one from months ago, but never a poor fit above a good one', () => {
  const months = job({ postedAt: '2026-05-01T00:00:00.000Z', skills: ['java', 'sql'] })
  const recent = job()
  const poor = job({ stage: 'intern' })
  expect(byBestMatch([poor, months, recent], (j) => matchJob(person(), j, withIncluded), Date.parse('2026-12-25'))).toEqual([recent, months, poor])
})
