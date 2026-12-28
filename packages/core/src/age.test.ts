import { expect, it } from 'vitest'
import { byAge, notTooOld } from './age.ts'

const now = Date.parse('2026-12-28T12:00:00Z')
const old = (days: number, postedAt = true) => { const at = new Date(now - days * 86_400_000).toISOString(); return { postedAt: postedAt ? at : null, firstSeen: postedAt ? '2020-01-01T00:00:00.000Z' : at } }

it('puts jobs from the last three days first, and earlier ones after them when there are few', () => {
  const [today, three, four, fourteen, fifteen] = [old(0), old(3), old(3.1), old(14), old(14.1)]
  expect(byAge([fourteen, today, fifteen, four, three], now)).toEqual({ recent: [today, three], earlier: [fourteen, four] })
})
it('shows only new jobs when there are ten', () => {
  const ten = Array.from({ length: 10 }, (_, i) => old(i / 5))
  expect(byAge([...ten, old(5)], now)).toEqual({ recent: ten, earlier: [] })
  expect(byAge([...ten.slice(1), old(5)], now).earlier).toHaveLength(1)
})
it('goes by when a job was found if it has no date', () => expect(notTooOld([old(2, false), old(20, false)], now)).toHaveLength(1))
