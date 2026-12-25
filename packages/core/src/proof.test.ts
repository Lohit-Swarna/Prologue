import { expect, it } from 'vitest'
import { proves, solve } from './proof.ts'

it('finds an answer that can be checked, for this puzzle only', async () => {
  const answer = await solve('a', 10)
  expect(await proves('a', answer, 10)).toBe(true)
  expect(await proves('a', answer, 40)).toBe(false)
  expect(await proves('b', answer, 10)).toBe(false)
})
it('can be stopped', () => expect(solve('a', 200, () => true)).rejects.toThrow('Cancelled'))
