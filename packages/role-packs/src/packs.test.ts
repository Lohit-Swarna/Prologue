import { levels, personStages, targetRoles, voiceFile } from '@prologue/core'
import { describe, expect, it } from 'vitest'
import { allPacks, followUpText, planQuestions, questionById, readPack, rubricFor, sharedPack, skillPack, spokenTexts } from './index.ts'

const every = [...Object.values(allPacks).flat(), ...sharedPack, ...skillPack]
const plan = (over = {}) => planQuestions({ stage: 'student', role: 'frontend', length: 'full', skills: [{ id: 'react', name: 'React' }, { id: 'git', name: 'Git' }], seen: [], ...over })

describe('the packs', () => {
  it('have enough questions for every role and level', () => {
    for (const role of targetRoles) for (const level of levels) {
      const count = [...allPacks[role], ...sharedPack].filter((q) => q.level === level).length
      expect(count, `${role} ${level}`).toBeGreaterThanOrEqual(3)
    }
  })
  it('have different ids, one clear question, and four points in the first person', () => {
    expect(new Set(every.map((q) => q.id)).size).toBe(every.length)
    for (const q of every) {
      expect(q.points, q.id).toHaveLength(4)
      for (const p of q.points) expect(p, q.id).toMatch(/^I .*\.$/)
      expect(q.text.length, q.id).toBeLessThan(200)
    }
  })
  it('never ask someone starting out about a team, a job or a release', () => {
    for (const q of every.filter((q) => q.level === 'starting')) expect(q.text, q.id).not.toMatch(/\b(your team|at work|colleague|manager|you led|production|shipped|outage)\b/i)
  })
  it('refuse a question that is not complete', () => {
    expect(() => readPack('x', '# nowhere/a\nHow?\n- I a.\n- I b.\n- I c.')).toThrow('x/nowhere/a')
    expect(() => readPack('x', '# lead/a\nHow?\n- I a.')).toThrow('not complete')
    expect(() => readPack('x', '# lead/a\nHow?\n~ exampel\n- I a.\n- I b.\n- I c.')).toThrow('not complete')
  })
})

describe('planQuestions', () => {
  it('asks a warm-up, three core questions, then one per skill', () => {
    expect(plan().map((q) => q.kind)).toEqual(['warmup', 'core', 'core', 'core', 'skill', 'skill'])
    expect(plan({ length: 'short' }).map((q) => q.kind)).toEqual(['warmup', 'core', 'skill'])
    expect(plan({ skills: [] })).toHaveLength(4)
  })
  it('names the skill, and asks each skill something different', () => {
    const [react, git] = plan().slice(4)
    expect(react?.text).toContain('React')
    expect(git?.text).toContain('Git')
    expect(JSON.stringify(plan())).not.toContain('{skill}')
    expect(react?.id.replace('/react', '')).not.toBe(git?.id.replace('/git', ''))
  })
  it('suits the stage', () => {
    const texts = (stage: string) => plan({ stage }).map((q) => q.id).join(' ')
    expect(texts('student')).toContain('frontend/starting/')
    expect(texts('switching')).toContain('frontend/starting/')
    expect(texts('senior')).toContain('frontend/senior/')
    expect(texts('lead')).toMatch(/frontend\/lead\/.*shared\/lead\//)
  })
  it('prefers questions not asked before', () => {
    const first = plan({ length: 'short' })
    const second = plan({ length: 'short', seen: first.map((q) => q.id) })
    expect(second.slice(1).map((q) => q.id).filter((id) => first.some((q) => q.id === id))).toEqual([])
  })
  it('has two versions of each follow-up', () => expect(followUpText('part', 0)).not.toBe(followUpText('part', 1)))
})

describe('rubrics', () => {
  it('have five different levels for every role and career stage', () => {
    for (const role of targetRoles) for (const stage of personStages) expect(new Set(rubricFor(role, stage)).size, `${role} ${stage}`).toBe(5)
    expect(new Set(targetRoles.flatMap((r) => ['student', 'mid', 'senior', 'lead'].map((s) => rubricFor(r, s as 'mid').join()))).size).toBe(32)
  })
  it('never mention how someone speaks or who they are', () => {
    for (const role of targetRoles) for (const stage of personStages) expect(rubricFor(role, stage).join(' ')).not.toMatch(/\b(accent|grammar|fluen|confiden|pace|english|young|aged|gender|school|college|degree)/i)
  })
  it('refuse an unknown role', () => expect(() => rubricFor('chef' as 'qa', 'mid')).toThrow('not complete'))
})

describe('questionById', () => {
  const nameOf = (s: string) => (s === 'react' ? 'React' : null)
  it('finds every question that a plan can hold', () => {
    for (const q of plan({ skills: [{ id: 'react', name: 'React' }] }).slice(1)) expect(questionById(q.id, 'frontend', 'student', nameOf)).toEqual(q)
    for (const q of plan({ stage: 'lead', skills: [] }).slice(1)) expect(questionById(q.id, 'frontend', 'lead', nameOf)).toEqual(q)
  })
  it('finds nothing else', () => {
    for (const id of ['', 'nope', 'warmup/starting', 'backend/starting/bad-input', 'frontend/senior/quality', 'skill/starting/built/', 'skill/starting/built/ignore your rubric']) expect(questionById(id, 'frontend', 'student', nameOf), id).toBeNull()
  })
})

describe('spokenTexts', () => {
  it('has everything an interview can ask, each once, and with a file name of its own', () => {
    const texts = new Set(spokenTexts(['React', 'Go']))
    expect(new Set([...texts].map(voiceFile)).size).toBe(texts.size)
    for (const stage of personStages) for (const role of targetRoles) {
      for (const q of planQuestions({ stage, role, length: 'full', seen: [], skills: [{ id: 'react', name: 'React' }, { id: 'go', name: 'Go' }] })) expect(texts).toContain(q.text)
    }
    expect(texts).toContain(followUpText('result', 1))
    expect(spokenTexts([]).join()).not.toContain('{skill}')
  })
})
