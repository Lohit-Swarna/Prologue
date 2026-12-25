import { describe, expect, it } from 'vitest'
import { addPast, interview, levelOf, missingFrom, newPractice, pointsCovered, restorePast, restorePractice, startInterview, timeLimits, type Interview, type InterviewEvent, type Question } from './index.ts'

const T0 = Date.parse('2026-12-25T10:00:00Z')
const q = (id: string, over: Partial<Question> = {}): Question => ({ id, kind: 'core', skill: null, text: `Ask ${id}?`, points: ['a', 'b', 'c'], follow: ['example', 'part', 'reason', 'result'], ...over })
const start = (over: Partial<Parameters<typeof startInterview>[0]> = {}) =>
  startInterview({ id: 'one', now: T0, length: 'full', extraTime: false, stage: 'student', role: 'frontend', questions: [q('w', { kind: 'warmup', follow: [], points: [] }), q('x'), q('y')], ...over })
const run = (state: Interview, ...events: InterviewEvent[]) => events.reduce(interview, state)
const say = (text: string, now = T0): InterviewEvent[] => [{ type: 'draft', text }, { type: 'answer', now }]
/** Lets time pass in small steps, as the page does. */
const wait = (state: Interview, minutes: number, from = T0) => {
  let s = state
  for (let t = 1; t <= minutes * 6; t++) s = interview(s, { type: 'tick', now: from + t * 10_000 })
  return s
}
const complete = 'For my last project I built a small shop page with two friends and I made the basket part, because it was the piece that everyone needed first, and in the end forty people used it.'

describe('missingFrom', () => {
  const all = ['example', 'part', 'reason', 'result'] as const
  it('finds nothing missing from a full answer', () => expect(missingFrom(complete, all, [])).toBeNull())
  it('asks for an example when an answer is short, but never twice', () => {
    expect(missingFrom('I like it.', all, [])).toBe('example')
    expect(missingFrom('I like it.', all, ['example'])).toBe('reason')
    expect(missingFrom('I like it.', [], [])).toBeNull()
  })
  it('asks for their part, the reasoning or the result', () => {
    const long = 'The project was a shop page made by the group for the college fair and it had a basket and a list of things to buy with pictures and prices'
    expect(missingFrom(long, all, [])).toBe('part')
    expect(missingFrom(`${long}, and I’m the one who made the basket`, all, [])).toBe('reason')
    expect(missingFrom(`${long}, and I made the basket because it was needed`, all, [])).toBe('result')
  })
  it('only looks at the length of an answer in another language', () => {
    const spanish = 'Hice la página de la tienda con dos amigos '.repeat(4)
    expect(missingFrom(spanish, all, [], 'es')).toBeNull()
    expect(missingFrom(spanish, all, [])).not.toBeNull()
    expect(missingFrom('ページを作りました。', all, [], 'ja')).toBe('example')
    expect(missingFrom('友だち二人と小さな店のページを作りました。'.repeat(4), all, [], 'ja')).toBeNull()
  })
  it('only looks at the length of an answer in Hindi', () => {
    expect(missingFrom('मैंने एक वेबसाइट बनाई', all, [])).toBe('example')
    expect(missingFrom('मैंने कॉलेज के लिए एक वेबसाइट बनाई '.repeat(5), all, [])).toBeNull()
  })
})

describe('interview', () => {
  it('moves on after a full answer, and asks up to two follow-ups after a thin one', () => {
    const s = run(start(), ...say('Hello, I study physics.'))
    expect([s.at, s.follow, s.turns.length]).toEqual([1, null, 1])
    expect(run(s, ...say(complete))).toMatchObject({ at: 2, follow: null, draft: '' })
    const one = run(s, ...say('A page.'))
    expect([one.at, one.follow]).toEqual([1, 'example'])
    const two = run(one, ...say('A shop.'))
    expect([two.at, two.follow]).toEqual([1, 'part'])
    expect(run(two, ...say('Nothing.'))).toMatchObject({ at: 2, follow: null })
  })
  it('asks only one follow-up in the short version', () => {
    const s = run(start({ length: 'short' }), ...say('Hello.'), ...say('A page.'))
    expect(s.follow).toBe('example')
    expect(run(s, ...say('A shop.')).at).toBe(2)
  })
  it('ends when every question is answered, and ignores later answers', () => {
    const s = run(start(), ...say('Hi'), ...say(complete), ...say(complete))
    expect(s).toMatchObject({ phase: 'review', ended: 'covered', countedAt: null })
    expect(run(s, ...say('More'))).toBe(s)
  })
  it('keeps the draft as typed, ignores an empty answer, and lets a question be skipped', () => {
    const s = run(start(), { type: 'draft', text: '  ' })
    expect(s.draft).toBe('  ')
    expect(interview(s, { type: 'answer', now: T0 })).toBe(s)
    expect(interview(s, { type: 'skip', now: T0 })).toMatchObject({ at: 1, turns: [] })
  })
  it('starts no new question after the target, and stops at the hard limit with the draft kept', () => {
    const late = wait(start(), 21)
    expect(run(late, ...say('Hi', T0 + 21 * 60_000))).toMatchObject({ phase: 'review', ended: 'time', turns: [{ text: 'Hi' }] })
    const full = wait(interview(start(), { type: 'draft', text: 'Half an ans' }), 31)
    expect(full).toMatchObject({ phase: 'review', ended: 'time', turns: [{ question: 'w', text: 'Half an ans' }] })
  })
  it('asks no follow-up once the target has passed', () => {
    const s = wait(run(start(), ...say('Hi')), 21)
    expect(run(s, ...say('A page.', T0 + 21 * 60_000))).toMatchObject({ phase: 'review', ended: 'time' })
  })
  it('ends when the last answer passes the hard limit', () => {
    const s = { ...start(), activeMs: 30 * 60_000 }
    expect(run(s, ...say('Hi'))).toMatchObject({ phase: 'review', ended: 'time' })
  })
  it('gives half as much time again when asked', () => {
    expect(timeLimits({ length: 'full', extraTime: true })).toEqual({ target: 30 * 60_000, stop: 45 * 60_000 })
    expect(timeLimits({ length: 'short', extraTime: false })).toEqual({ target: 7 * 60_000, stop: 10 * 60_000 })
  })
  it('does not count a pause, or the time a device was asleep', () => {
    const s = interview(start(), { type: 'pause', now: T0 + 5000 })
    expect(s).toMatchObject({ phase: 'paused', activeMs: 5000 })
    expect(run(s, { type: 'tick', now: T0 + 9000 })).toBe(s)
    // Spoken words can arrive just after the pause.
    expect(interview(s, { type: 'draft', text: 'x' })).toEqual({ ...s, draft: 'x' })
    const back = interview(s, { type: 'resume', now: T0 + 3_600_000 })
    expect(back).toMatchObject({ phase: 'answering', activeMs: 5000 })
    expect(interview(back, { type: 'resume', now: T0 })).toBe(back)
    expect(interview(start(), { type: 'tick', now: T0 + 3_600_000 })).toMatchObject({ phase: 'paused', activeMs: 0 })
    expect(run(start(), ...say('Hi', T0 + 3_600_000))).toMatchObject({ phase: 'answering', at: 1, activeMs: 0 })
  })
  it('can be stopped early, even while paused, and keeps what was written', () => {
    expect(run(start(), { type: 'draft', text: 'Partly' }, { type: 'pause', now: T0 }, { type: 'stop', now: T0 })).toMatchObject({ phase: 'review', ended: 'stopped', turns: [{ text: 'Partly' }] })
  })
  it('takes ticks and a note in the review only', () => {
    expect(interview(start(), { type: 'cover', question: 'x', point: 1 }).covered).toEqual({})
    expect(interview(start(), { type: 'note', text: 'x' }).note).toBe('')
    const s = run(start(), ...say('Hi'), ...say(complete), { type: 'stop', now: T0 }, { type: 'cover', question: 'x', point: 2 }, { type: 'cover', question: 'x', point: 0 }, { type: 'note', text: 'Slow down' })
    expect([s.covered, s.note, pointsCovered(s)]).toEqual([{ x: [0, 2] }, 'Slow down', { covered: 2, of: 3 }])
    expect(interview(s, { type: 'cover', question: 'x', point: 2 }).covered).toEqual({ x: [0] })
    expect(pointsCovered({ ...s, covered: {} })).toEqual({ covered: 0, of: 3 })
  })
  it('pitches questions at the stage', () => expect([levelOf('student'), levelOf('returning'), levelOf('senior'), levelOf('lead')]).toEqual(['starting', 'working', 'senior', 'lead']))
})

describe('speech written down online', () => {
  it('can move to the device in the middle of an interview', () => {
    const online = startInterview({ id: 'a', now: 0, length: 'short', extraTime: false, stage: 'student', role: 'frontend', questions: [], voice: 'token' })
    expect([online.voice, online.session, interview(online, { type: 'voiceHere' }).voice]).toEqual(['token', null, null])
  })
})

describe('saving', () => {
  it('comes back paused after a refresh, with everything written so far', () => {
    const s = run(start(), ...say('Hi'), ...say('A page.'), { type: 'draft', text: 'Half' })
    const back = restorePractice(JSON.parse(JSON.stringify({ current: s }))).current
    expect(back).toEqual({ ...s, phase: 'paused', countedAt: null })
  })
  it('keeps finished interviews, and drops one with no answers', () => {
    const done = run(start(), ...say('Hi'), { type: 'stop', now: T0 }, { type: 'note', text: 'n' })
    const kept = addPast([], done)
    expect(kept).toEqual([done])
    expect(restorePast(JSON.parse(JSON.stringify(kept)))).toEqual(kept)
    expect(addPast(kept, done)).toEqual(kept)
    expect(addPast(kept, start({ id: 'two' }))).toBe(kept)
    expect(restorePast([start()])).toEqual([])
  })
  it('keeps the choices made last time', () => {
    const prefs = { ai: true, own: true, online: true, length: 'full', extraTime: true, aloud: true }
    expect(restorePractice({ prefs })).toEqual({ current: null, prefs })
  })
  it('accepts nothing that is not an interview', () => {
    const good = JSON.parse(JSON.stringify(start())) as Record<string, unknown>
    for (const bad of [null, 'x', {}, { ...good, stage: 'king' }, { ...good, at: 9 }, { ...good, at: 'x' }, { ...good, startedAt: 'soon' }, { ...good, questions: [{ id: 1 }] }]) {
      expect([restorePractice({ current: bad }), restorePast([bad])]).toEqual([newPractice, []])
    }
    const odd = { ...good, phase: 'review', ended: 'x', length: 'short', activeMs: -4, note: 5, covered: { x: [1, 7, 'a'], zz: [1] }, turns: [{ question: 'x', text: 'ok', follow: 'zz' }, { question: 'none', text: 'x' }, { question: 'x', text: '' }],
      questions: [{ id: 'x', text: 'Ask?', kind: 'odd', skill: 'react', points: ['a', 2, 'c'], follow: ['part', 'odd'] }] }
    expect(restorePractice({ current: odd }).current).toMatchObject({
      phase: 'review', ended: 'covered', length: 'short', activeMs: 0, note: '', covered: { x: [1] }, turns: [{ question: 'x', text: 'ok', follow: null }],
      questions: [{ kind: 'core', skill: 'react', points: ['a', 'c'], follow: ['part'] }],
    })
  })
})

describe('with an AI', () => {
  const quote = 'I made the basket part'
  const judgement = { score: 4 as const, quote, worked: 'w', missing: 'm', stronger: 's', practise: 'p' }
  const asked = () => run(start({ session: 'signed' }), ...say('Hi'), ...say('A page.'))
  it('waits for the words of a follow-up that the state machine chose', () => {
    expect(asked()).toMatchObject({ follow: 'example', wording: { is: 'waiting' } })
    const s = run(asked(), { type: 'worded', text: 'Which page?', turn: 2 })
    expect(s.wording).toEqual({ is: 'ready', text: 'Which page?' })
    expect(run(s, ...say(complete)).turns.at(-1)).toMatchObject({ follow: 'example', asked: 'Which page?' })
  })
  it('asks the prepared follow-up when none come, or they come late', () => {
    expect(run(asked(), { type: 'worded', text: null, turn: 2 })).toMatchObject({ follow: 'example', wording: null })
    const next = run(asked(), ...say('A shop.'))
    expect(run(next, { type: 'worded', text: 'Which page?', turn: 2 })).toBe(next)
    expect(run(start(), ...say('Hi'), ...say('A page.')).wording).toBeNull()
  })
  it('does not wait after a refresh', () => expect(restorePractice(JSON.parse(JSON.stringify({ current: asked() }))).current).toMatchObject({ follow: 'example', wording: null, session: 'signed' }))
  const done = () => run(start({ session: 'signed' }), ...say('Hi'), ...say(complete), ...say(complete))
  it('shows a level only with the person\'s own words', () => {
    expect(run(done(), { type: 'judged', question: 'x', judgement }).judged).toEqual({ x: judgement })
    expect(run(done(), { type: 'judged', question: 'x', judgement: { ...judgement, quote: 'I am the very best' } }).judged.x?.score).toBeNull()
    expect(run(done(), { type: 'judged', question: 'nope', judgement }).judged).toEqual({})
    const early = asked()
    expect(run(early, { type: 'judged', question: 'x', judgement })).toBe(early)
  })
  it('lets someone mark feedback as wrong, and take that back', () => {
    const s = run(done(), { type: 'judged', question: 'x', judgement }, { type: 'dispute', question: 'x' }, { type: 'dispute', question: 'y' })
    expect(s.disputed).toEqual(['x'])
    expect(run(s, { type: 'dispute', question: 'x' }).disputed).toEqual([])
    expect(restorePast(JSON.parse(JSON.stringify([s])))).toEqual([s])
  })
  it('does not trust a level in a file', () => {
    const s = { ...done(), judged: { x: { ...judgement, quote: 'made up by someone' }, y: { score: 9 } } }
    expect(restorePast([s])[0]?.judged).toMatchObject({ x: { score: null }, y: { score: null } })
  })
})
