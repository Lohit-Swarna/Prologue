import type { Ledger, Refusal } from '@prologue/interviewer'
import { database } from '../settings.ts'

/** What an average full interview with its report costs, so that one is not started without the money to finish it. */
const ONE_INTERVIEW = 400_000

/** Keeps the counts in the database, through the only four functions it offers. */
export function ledgerAt(url: string, key: string, { perVisitor, dayLimit }: { perVisitor: number; dayLimit: number }): Ledger {
  const ask = database(url, key)
  const call = async (name: string, body: object) => (await ask(name, body)) as Refusal | null
  const start = { p_per_visitor: perVisitor, p_day_limit: dayLimit, p_one_costs: ONE_INTERVIEW }
  return {
    room: (visitor) => call('interview_room', { p_visitor: visitor, ...start }),
    begin: (session, visitor, seconds) => call('interview_begin', { p_id: session, p_visitor: visitor, p_seconds: seconds, ...start }),
    reserve: (session, step, most, micros) => call('interview_reserve', { p_id: session, p_step: step, p_most: most, p_micros: micros, p_day_limit: dayLimit }),
    spent: async (reserved, micros) => { await call('interview_spent', { p_reserved: reserved, p_micros: micros }) },
  }
}
