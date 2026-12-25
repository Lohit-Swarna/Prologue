import type { Ask, LanguageModel, Reply } from './model.ts'
import type { Ledger, Refusal } from './service.ts'
import type { SpeechWriter } from './writer.ts'

/** A model for tests. It gives the prepared replies in order and keeps what it was asked. */
export function fakeModel(replies: (object | null | Error)[], micros = 1000): LanguageModel & { asked: Ask<unknown>[] } {
  const asked: Ask<unknown>[] = []
  return {
    asked,
    most: () => 10_000,
    ask: <T>(ask: Ask<T>): Promise<Reply<T>> => {
      asked.push(ask as Ask<unknown>)
      const next = replies.shift() ?? null
      if (next instanceof Error) return Promise.reject(next)
      const read = ask.shape.safeParse(next)
      return Promise.resolve({ value: read.success ? read.data : null, micros })
    },
  }
}
/** Counts as the database does, for tests. */
export function fakeLedger(perVisitor = 2, dayLimit = 100_000): Ledger & { total(): number } {
  const interviews = new Map<string, { visitor: string; phrase: number; judge: number; write: number }>()
  let total = 0
  const room = (visitor: string): Refusal | null =>
    [...interviews.values()].filter((i) => i.visitor === visitor).length >= perVisitor ? 'visitor' : total >= dayLimit ? 'busy' : null
  return {
    total: () => total,
    room: (visitor) => Promise.resolve(room(visitor)),
    begin: (id, visitor) => {
      const why = room(visitor) ?? (interviews.has(id) ? 'used' : null)
      if (!why) interviews.set(id, { visitor, phrase: 0, judge: 0, write: 0 })
      return Promise.resolve(why)
    },
    reserve: (id, step, most, micros) => {
      const at = interviews.get(id)
      if (!at) return Promise.resolve('ended')
      if (at[step] >= most) return Promise.resolve('turns')
      if (total + micros > dayLimit) return Promise.resolve('busy')
      at[step]++
      total += micros
      return Promise.resolve(null)
    },
    spent: (reserved, micros) => { total += micros - reserved; return Promise.resolve() },
  }
}
/** Gives the prepared texts in order, and keeps the length and language of what it heard. */
export function fakeWriter(texts: (string | Error)[]): SpeechWriter & { heard: { bytes: number; language: string }[] } {
  const heard: { bytes: number; language: string }[] = []
  return {
    heard, most: (seconds) => Math.ceil(seconds) * 100,
    write: (sound, language) => {
      heard.push({ bytes: sound.length, language })
      const next = texts.shift() ?? ''
      return next instanceof Error ? Promise.reject(next) : Promise.resolve(next)
    },
  }
}
