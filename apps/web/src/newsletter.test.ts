import { expect, it } from 'vitest'
import { mayAsk, notNow, noteVisit, type CardMemory } from './newsletter.ts'

const start: CardMemory = { firstDay: '', opened: [], refusals: 0, quietUntil: 0, asked: false }
const monday = new Date(2026, 11, 21, 9).getTime()
const DAY = 86_400_000
const no = { saved: false, practised: false }

it('does not ask a new visitor, and asks after three jobs, a saved job, a report or a second day', () => {
  let m = noteVisit(start, monday, null)
  expect(mayAsk(m, monday, no)).toBe(false)
  for (const job of ['a', 'b', 'b', 'a']) m = noteVisit(m, monday, job)
  expect(mayAsk(m, monday, no)).toBe(false)
  expect(mayAsk(m, monday, { ...no, saved: true })).toBe(true)
  expect(mayAsk(m, monday, { ...no, practised: true })).toBe(true)
  expect(mayAsk(m, monday + DAY, no)).toBe(true)
  expect(mayAsk(noteVisit(m, monday, 'c'), monday, no)).toBe(true)
})
it('waits 30 days after "Not now", and stops for good after the second', () => {
  const m = notNow(noteVisit(start, monday, null), monday)
  const saved = { ...no, saved: true }
  expect(mayAsk(m, monday + 29 * DAY, saved)).toBe(false)
  expect(mayAsk(m, monday + 30 * DAY, saved)).toBe(true)
  expect(mayAsk(notNow(m, monday + 30 * DAY), monday + 400 * DAY, saved)).toBe(false)
  expect(mayAsk({ ...m, asked: true }, monday + 400 * DAY, saved)).toBe(false)
})
