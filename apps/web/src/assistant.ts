import { gmail, outlook, serversIn, skillsIn, type MailName } from '@prologue/assistant'
import { startChat, type Card, type Change, type Chat, type Desk, type Problem, toolsFor } from '@prologue/assistant/chat'
import type { JobSummary } from '@prologue/jobs/types'
import { useSyncExternalStore } from 'react'
import { brand } from '../../../brand.config.ts'
import { currentHome } from './country.ts'
import { extrasStore, mailToken, secrets } from './extras.ts'
import { detailOf, listJobs } from './jobs-data.ts'
import { setupStore } from './profile.ts'
import { whenForgotten } from './stored.ts'
import { track, trackerStore } from './tracker.ts'

export type Entry =
  | { type: 'me'; text: string }
  | { type: 'said'; text: string }
  | { type: 'step'; name: string; server: string | null }
  | { type: 'card'; card: Card }
  | { type: 'ask'; change: Change; answer: boolean | null }
/** Mail or servers, and never both in one chat: a letter with a trick in it could otherwise send things to a server. */
export interface Sources { mail: MailName | null; servers: string[] }
interface Talk { entries: Entry[]; busy: boolean; problem: Problem | null; unsent: string; cost: number; sources: Sources; started: boolean }

const fresh: Talk = { entries: [], busy: false, problem: null, unsent: '', cost: 0, sources: { mail: null, servers: [] }, started: false }
// Only in memory. A chat is gone when the tab is closed or reloaded.
let talk = fresh
let chat: Chat | null = null
let stopping: AbortController | null = null
let answerAsk: ((yes: boolean) => void) | null = null
const listeners = new Set<() => void>()
const set = (part: Partial<Talk>) => { talk = { ...talk, ...part }; listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useTalk = (): Talk => useSyncExternalStore(subscribe, () => talk, () => fresh)

const add = (entry: Entry) => set({ entries: [...talk.entries, entry] })
export function newChat(): void {
  stop()
  chat = null
  set({ ...fresh, sources: talk.sources })
}
export function stop(): void { stopping?.abort(); answer(false) }
export const choose = (sources: Sources): void => { if (!talk.started) set({ sources }) }
/** The person's answer to a change the assistant wants to make. */
export function answer(yes: boolean): void {
  const waiting = answerAsk
  if (!waiting) return
  answerAsk = null
  set({ entries: talk.entries.map((e) => (e.type === 'ask' && e.answer === null ? { ...e, answer: yes } : e)) })
  waiting(yes)
}
whenForgotten(newChat)

async function begin(language: string): Promise<Chat> {
  const extras = await extrasStore.read()
  const { servers: tokens } = secrets()
  const { mail, servers: picked } = talk.sources
  const token = mail && mailToken(mail)
  const box = token ? mail : null
  const skills = skillsIn(extras)
  const desk: Desk = {
    jobs: (everywhere) => listJobs(everywhere ? 'all' : currentHome()),
    async find(id) {
      const among = (jobs: JobSummary[]) => jobs.find((j) => j.id === id)
      // The list for every country is large, so it is read last.
      const job = (await trackerStore.read())[id]?.job ?? among(await listJobs(currentHome())) ?? among(await listJobs('all'))
      return job ? { job, detail: await detailOf(id).catch(() => null) } : null
    },
    me: async () => ({ profile: (await setupStore.read()).profile, home: currentHome() }),
    saved: async () => Object.values(await trackerStore.read()).flatMap(({ job, state }) => (state ? [{ job, state }] : [])),
    async change({ jobs, state }) {
      for (const job of jobs) await track(job, { state, ...(state && { url: (await detailOf(job.id).catch(() => null))?.url ?? null }) })
    },
    allow: (change) => new Promise((resolve) => { answerAsk = resolve; add({ type: 'ask', change, answer: null }) }),
    show: (card) => add({ type: 'card', card }),
    skills, mail: box && token ? (box === 'gmail' ? gmail(token) : outlook(token)) : null, now: Date.now,
  }
  return startChat({
    apiKey: () => secrets().claude, model: extras.model, tools: toolsFor(desk), skills, brand: brand.name, language, now: Date.now(),
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    servers: box ? [] : serversIn(extras).filter((s) => picked.includes(s.name)).map((s) => ({ ...s, token: tokens[s.name] ?? '' })),
    onSaid(said) {
      const last = talk.entries.at(-1)
      if (said.type === 'step') add(said)
      else if (last?.type === 'said') set({ entries: [...talk.entries.slice(0, -1), { type: 'said', text: last.text + said.text }] })
      else add({ type: 'said', text: said.text })
    },
  })
}

export async function say(text: string, language: string): Promise<void> {
  if (talk.busy) return
  const mine = (stopping = new AbortController())
  const before = talk.entries
  set({ busy: true, problem: null, unsent: '', started: true, entries: [...before, { type: 'me', text }] })
  const current = (chat ??= await begin(language))
  const problem = await current.send(text, mine.signal)
  // A new chat was started meanwhile.
  if (chat !== current) return
  // What was not answered is not part of the chat, so the message goes back to be sent again or changed.
  if (problem || mine.signal.aborted) set({ busy: false, problem, unsent: text, cost: current.cost(), entries: before, started: before.length > 0 })
  else set({ busy: false, cost: current.cost() })
  if (!talk.started) chat = null
}
