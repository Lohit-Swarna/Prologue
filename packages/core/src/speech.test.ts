import { expect, it } from 'vitest'
import { cleanSpeech, cutAt, isSilent, joinSpeech, loudness, SPEECH_RATE } from './index.ts'

const sound = (seconds: number, level = 0.1) => Float32Array.from({ length: seconds * SPEECH_RATE }, (_, i) => level * Math.sin(i / 5))
const join = (...parts: Float32Array[]) => {
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { all.set(p, at); at += p.length }
  return all
}

it('cuts at a pause after ten seconds, or before the model’s limit', () => {
  expect(cutAt(sound(9))).toBeNull()
  expect(cutAt(join(sound(4), sound(1, 0), sound(4)))).toBeNull()
  expect((cutAt(join(sound(12), sound(1, 0), sound(3))) ?? 0) / SPEECH_RATE).toBeCloseTo(12.4, 1)
  expect(cutAt(sound(20))).toBeNull()
  expect(cutAt(sound(29))).toBe(28 * SPEECH_RATE)
})
it('knows silence from quiet speech', () => {
  expect(isSilent(sound(2, 0.001))).toBe(true)
  expect(isSilent(join(sound(2, 0), sound(1, 0.02)))).toBe(false)
  expect(loudness(new Float32Array())).toBe(0)
})
it('drops sound marks and runaway repetition, but keeps ordinary words', () => {
  expect(cleanSpeech(' [BLANK_AUDIO] I built (music) a shop. ')).toBe('I built a shop.')
  expect(cleanSpeech('I think I think I think I think I think it works')).toBe('I think it works')
  expect(cleanSpeech('It was very very good')).toBe('It was very very good')
})
it('adds speech after what is written', () => {
  expect([joinSpeech('', 'Hi.'), joinSpeech('A', 'b'), joinSpeech('A\n', 'b'), joinSpeech('A', '')]).toEqual(['Hi.', 'A b', 'A\nb', 'A'])
})
