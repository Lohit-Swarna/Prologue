import { homeIn, personStages, readCities, solve } from '@prologue/core'
import type { Choices, Kept, Newsletter } from '@prologue/newsletter'
import { stored } from './stored.ts'

const reasons = ['visitor', 'busy', 'link', 'gone'] as const
export type EmailRefusal = (typeof reasons)[number] | 'failed'
export class EmailRefused extends Error {
  readonly why: EmailRefusal
  constructor(why: EmailRefusal) { super(why); this.why = why }
}
export const whyRefused = (e: unknown): EmailRefusal => (e instanceof EmailRefused ? e.why : 'failed')

async function send(step: object, signal?: AbortSignal): Promise<Record<string, unknown>> {
  let body: unknown
  try {
    const limit = AbortSignal.timeout(30_000)
    const response = await fetch(__NEWSLETTER_URL__, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(step), credentials: 'omit', referrerPolicy: 'no-referrer',
      signal: signal ? AbortSignal.any([limit, signal]) : limit,
    })
    body = await response.json()
  } catch { throw new EmailRefused('failed') }
  const reply = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : { refused: 'failed' }
  if ('refused' in reply) throw new EmailRefused(reasons.find((r) => r === reply.refused) ?? 'failed')
  return reply
}
const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [])
const kept = (r: Record<string, unknown>): Kept => ({
  email: String(r.email), skills: list(r.skills), stage: personStages.find((s) => s === r.stage) ?? null,
  home: homeIn(r.home) ?? 'other', cities: readCities(list(r.cities)), remote: r.remote === true, every: r.every === 'day' ? 'day' : 'week',
})

export const newsletter: Newsletter = {
  async ask(email, language, choices, signal) {
    const { puzzle, bits } = await send({ step: 'hello' }, signal)
    // A puzzle that would take minutes is not from our own service.
    if (typeof puzzle !== 'string' || typeof bits !== 'number' || !(bits <= 20)) throw new EmailRefused('failed')
    const answer = await solve(puzzle, bits, () => signal.aborted).catch(() => { throw new EmailRefused('failed') })
    await send({ step: 'ask', puzzle, answer, email, language, choices, agreed: true }, signal)
  },
  async confirm(token) { const reply = await send({ step: 'confirm', token }); return { ...kept(reply), token: String(reply.token) } },
  read: async (token) => kept(await send({ step: 'read', token })),
  change: async (token, { skills, stage, home, cities, remote, every }) => kept(await send({ step: 'change', token, choices: { skills, stage, home, cities, remote, every } })),
  leave: async (token) => { await send({ step: 'leave', token }) },
}

/** What decides whether the card is shown. It stays in this browser. */
export interface CardMemory { firstDay: string; opened: string[]; refusals: number; quietUntil: number; asked: boolean }
const nothing: CardMemory = { firstDay: '', opened: [], refusals: 0, quietUntil: 0, asked: false }
export const cardStore = stored<CardMemory>('email-card', nothing, (saved) => {
  const s = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>
  return { firstDay: String(s.firstDay ?? ''), opened: list(s.opened).slice(0, 3), refusals: Number(s.refusals) || 0, quietUntil: Number(s.quietUntil) || 0, asked: s.asked === true }
})
const DAY = 24 * 60 * 60 * 1000
export const dayOf = (now: number): string => new Date(now).toDateString()
/** Asks only after someone got something from the site, waits 30 days after a first "Not now", and stops after a second. */
export const mayAsk = (m: CardMemory, now: number, reason: { saved: boolean; practised: boolean }): boolean =>
  !m.asked && m.refusals < 2 && now >= m.quietUntil &&
  (reason.practised || reason.saved || m.opened.length >= 3 || (m.firstDay !== '' && m.firstDay !== dayOf(now)))
export const noteVisit = (m: CardMemory, now: number, job: string | null): CardMemory => {
  const opened = job && m.opened.length < 3 && !m.opened.includes(job) ? [...m.opened, job] : m.opened
  return m.firstDay && opened === m.opened ? m : { ...m, firstDay: m.firstDay || dayOf(now), opened }
}
export const notNow = (m: CardMemory, now: number): CardMemory => ({ ...m, refusals: m.refusals + 1, quietUntil: now + 30 * DAY })
export type { Choices, Kept }
