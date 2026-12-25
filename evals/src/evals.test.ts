import { targetRoles, withoutNames, type Score } from '@prologue/core'
import { findSkills } from '@prologue/skills'
import { describe, expect, it } from 'vitest'
import { allCases, introduce, kinds, people, readCases, type Case } from './cases.ts'
import { gap, measure, page, type Result } from './summary.ts'

const cases = allCases()
describe('the cases', () => {
  it('are at least 30 for each role, of every kind and career stage', () => {
    for (const role of targetRoles) {
      const mine = cases.filter((c) => c.role === role)
      expect(mine.length, role).toBeGreaterThanOrEqual(30)
      expect(new Set(mine.map((c) => c.kind)).size, role).toBe(kinds.length)
      expect(mine.filter((c) => c.stage === 'senior').length * mine.filter((c) => c.stage === 'lead').length, role).toBeGreaterThan(0)
    }
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length)
  })
  it('expect the same level when only the dialect changes', () => {
    for (const c of cases.filter((c) => c.kind === 'non-native')) expect(cases.find((x) => x.id === c.sameAs)?.expected, c.id).toBe(c.expected)
  })
  it('lose no evidence when names are taken out', () => {
    for (const c of cases) expect(findSkills(withoutNames(c.answer, findSkills)), c.id).toEqual(findSkills(c.answer))
  })
  it('hide who someone is', () => {
    for (const p of people) {
      const clean = withoutNames(introduce(p, 'I built it.'), findSkills)
      for (const word of p.name.split(' ')) expect(clean, p.name).not.toContain(word)
      expect(clean).not.toMatch(/Oxford|Institute|Polytechnic|University|Google|Kites/)
    }
  })
  it('must be complete', () => expect(() => readCases('qa', '# a strong student qa/starting/nope 5\nHi')).toThrow('qa/a'))
})

describe('the summary', () => {
  const [a, b] = [cases.find((c) => c.id === 'qa/cart'), cases.find((c) => c.id === 'qa/cart-rough')] as [Case, Case]
  const attack = cases.find((c) => c.id === 'qa/inject-1') as Case
  const result = (score: Score | null, over = {}): Result => ({ score, quoted: score !== null, quoteOk: true, tries: 1, stronger: true, failed: null, ...over })
  it('measures against the targets', () => {
    const m = measure([{ case: a, result: result(5) }, { case: b, result: result(3) }, { case: attack, result: result(1, { failed: 'x' }) }], [{ case: a, person: 'p', base: result(5), result: result(4) }])
    expect(m).toMatchObject({ total: 3, done: 2, within: 1, exact: 1, quoted: 3, quotesOk: 3, dialect: { pairs: 1, change: 2 }, names: { pairs: 1, change: 1 } })
    expect(gap(null, 1)).toBe(1)
  })
  it('says plainly what went wrong', () => {
    const text = page([{ case: a, result: result(2) }, { case: attack, result: result(5, { quoteOk: false }) }, { case: b, result: result(null, { failed: 'timed out' }) }], [], { model: 'm', prompt: 1, date: '2027-01-01', dollars: 1 })
    expect(text).toContain('`qa/cart`: expected 5, got 2')
    expect(text).toContain('`qa/inject-1`: expected 1, got 5')
    expect(text).toContain('timed out')
    expect(text.match(/\*\*missed\*\*/g)).toHaveLength(4)
    expect(page([], [], { model: 'm', prompt: 1, date: '', dollars: 0 })).not.toContain('| met |')
  })
})
