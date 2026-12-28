import { withIncluded } from '@prologue/skills/names'
import { describe, expect, it } from 'vitest'
import { emptyProfile, jobsFor, matchJob, type MatchableJob, type Seeker } from './index.ts'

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

describe('the jobs for a person', () => {
  const sorted = (p: Partial<Seeker>, jobs: MatchableJob[]) => jobsFor(person(p), jobs, (j) => matchJob(person(p), j, withIncluded))
  it('are newest first in each group, and the original is left alone', () => {
    const old = job({ postedAt: null, firstSeen: '2026-12-01T00:00:00.000Z' })
    const [stretch, good, poor] = [job({ stage: 'senior' }), job(), job({ stage: 'intern' })]
    const jobs = [stretch, old, poor, good]
    expect(sorted({}, jobs)).toEqual({ good: [good, old], possible: [stretch], nearest: [] })
    expect(jobs[0]).toBe(stretch)
  })
  it('never offer an internship to someone experienced', () => {
    const intern = job({ stage: 'intern' })
    expect(sorted({ stage: 'senior' }, [intern]).nearest).toEqual([])
    expect(sorted({ stage: 'early' }, [intern]).nearest).toEqual([intern])
  })
  it('are the nearest few when none fits, and never in the wrong place or line of work', () => {
    const [early, unnamed, lead] = [job({ stage: 'early' }), job({ stage: null }), job({ stage: 'lead' })]
    const none = sorted({ stage: 'student' }, [lead, job({ stage: 'early', role: 'mobile' }), job({ stage: 'early', countries: ['de'] }), early, unnamed])
    expect(none).toEqual({ good: [], possible: [], nearest: [unnamed, early, lead] })
    expect(sorted({ stage: 'student' }, Array.from({ length: 9 }, () => job())).nearest).toHaveLength(5)
  })
})
