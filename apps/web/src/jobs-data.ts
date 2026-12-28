import { drawnFor, type Home } from '@prologue/core'
import { shardOf, type FirstPage, type JobDetail, type JobsMeta, type JobSummary } from '@prologue/jobs/types'
import { createContext, useContext, useEffect, useState } from 'react'

export const FirstPageContext = createContext<FirstPage | null>(null)

const cache = new Map<string, Promise<unknown>>()
function load<T>(name: string): Promise<T> {
  let request = cache.get(name)
  if (!request) {
    request = fetch(`${import.meta.env.BASE_URL}jobs/${name}.json`, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json() as Promise<unknown>
    })
    request.catch(() => cache.delete(name))
    cache.set(name, request)
  }
  return request as Promise<T>
}
/** The list for a country, or every job. A country without jobs of its own gets those open to people anywhere. */
export type Where = Home | 'all'
const listOf = (meta: JobsMeta, where: Where) => (meta.lists[where] ? where : 'other')
async function loadList(meta: JobsMeta, where: Where): Promise<JobSummary[]> {
  const name = listOf(meta, where)
  return (await Promise.all(Array.from({ length: meta.lists[name]?.files ?? 0 }, (_, i) => load<JobSummary[]>(`${name}-${i}`)))).flat()
}

/** For the assistant: a list, and one job with its details. */
export const listJobs = async (where: Where): Promise<JobSummary[]> => loadList((await load<FirstPage>('first')).meta, where)
export const detailOf = async (id: string): Promise<JobDetail | null> => (await load<Record<string, JobDetail>>(`detail-${shardOf(id)}`))[id] ?? null

const newest = (): Promise<FirstPage | null> => fetch(`${import.meta.env.BASE_URL}jobs/first.json`, { cache: 'no-cache' }).then((r) => (r.ok ? (r.json() as Promise<FirstPage>) : null))

/** How often an open page asks whether a newer list has been published. */
const CHECK_EVERY = 5 * 60 * 1000

/** `count` is the whole list, and `here` how much of it is in the country itself. */
export interface JobsView { count: number; here: number; status: 'loading' | 'ready' | 'none' | 'error'; meta: JobsMeta | null; jobs: JobSummary[]; complete: boolean }
interface Loaded { where: Where | null; status: JobsView['status']; meta: JobsMeta | null; jobs: JobSummary[]; complete: boolean }
export interface LiveJobs extends JobsView { newer: boolean; refresh: () => void; /** Asks for the newest list now, and shows it. False when it could not ask. */ look: () => Promise<boolean> }

/** Whether jobs loaded for one place may be shown for another. Those already in the page are for one country. */
const suits = (loaded: Where | null, where: Where | null) => loaded === where || (loaded === null && where === drawnFor) || where === null

/** Starts with the jobs already in the page, then loads the rest. Until `where` is known, only those are given. */
export function useJobs(where: Where | null, attempt: number): LiveJobs {
  const prerendered = useContext(FirstPageContext)
  const [latest, setLatest] = useState<FirstPage | null>(null)
  const [waiting, setWaiting] = useState<FirstPage | null>(null)
  const first = latest ?? prerendered
  const [view, setView] = useState<Loaded>({ where: null, status: first ? 'ready' : 'loading', meta: first?.meta ?? null, jobs: first?.jobs ?? [], complete: false })
  useEffect(() => {
    if (!where) return
    let live = true
    async function run(where: Where) {
      let meta = first?.meta ?? null
      try {
        meta ??= (await load<FirstPage>('first')).meta
        const jobs = await loadList(meta, where)
        if (live) setView({ where, status: 'ready', meta, jobs, complete: true })
      } catch (error) {
        const none = error instanceof Error && error.message === 'HTTP 404' && !meta
        if (live) setView((v) => ({ where, status: none ? 'none' : 'error', meta, jobs: suits(v.where, where) ? v.jobs : [], complete: false }))
      }
    }
    void run(where)
    return () => { live = false }
  }, [first, where, attempt])
  const shownAt = view.meta?.updatedAt
  useEffect(() => {
    if (!shownAt) return
    let live = true
    let checked = Date.now()
    const check = () => {
      if (document.hidden || Date.now() - checked < CHECK_EVERY) return
      checked = Date.now()
      newest().then((page) => { if (live && page && page.meta.updatedAt > shownAt) setWaiting(page) }, () => { /* Offline. The next check may work. */ })
    }
    const timer = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => { live = false; clearInterval(timer); document.removeEventListener('visibilitychange', check) }
  }, [shownAt])
  // The list never moves under someone who is reading it. They choose when to see the new one.
  const show = (page: FirstPage | null) => { cache.clear(); setLatest(page); setWaiting(null) }
  const refresh = () => show(waiting)
  const look = async () => {
    const page = await newest().catch(() => null)
    // The same list is loaded again too, in case only part of it had arrived.
    if (page && !(shownAt && page.meta.updatedAt < shownAt)) show(page)
    return page !== null
  }
  const list = view.meta?.lists[listOf(view.meta, where ?? drawnFor)]
  const now = suits(view.where, where) ? view : { ...view, status: 'loading' as const, jobs: [], complete: false }
  return { status: now.status, meta: now.meta, jobs: now.jobs, complete: now.complete, count: list?.count ?? 0, here: list?.here ?? 0, newer: waiting !== null, refresh, look }
}

export function useDetail(id: string): { status: 'loading' | 'ready' | 'error'; detail: JobDetail | null } {
  const [found, setFound] = useState<{ id: string; detail: JobDetail | null } | null>(null)
  useEffect(() => {
    let live = true
    load<Record<string, JobDetail>>(`detail-${shardOf(id)}`)
      .then((shard) => live && setFound({ id, detail: shard[id] ?? null }), () => live && setFound({ id, detail: null }))
    return () => { live = false }
  }, [id])
  if (found?.id !== id) return { status: 'loading', detail: null }
  return { status: found.detail ? 'ready' : 'error', detail: found.detail }
}
