import { shardOf, type FirstPage, type JobDetail, type JobsMeta, type JobSummary } from '@prologue/jobs/types'
import { createContext, useContext, useEffect, useState } from 'react'

export const FirstPageContext = createContext<FirstPage | null>(null)

const cache = new Map<string, Promise<unknown>>()
function load<T>(name: string): Promise<T> {
  let request = cache.get(name)
  if (!request) {
    request = fetch(`${import.meta.env.BASE_URL}jobs/${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json() as Promise<unknown>
    })
    request.catch(() => cache.delete(name))
    cache.set(name, request)
  }
  return request as Promise<T>
}
const loadList = async (name: 'local' | 'elsewhere', files: number) =>
  (await Promise.all(Array.from({ length: files }, (_, i) => load<JobSummary[]>(`${name}-${i}`)))).flat()

export interface JobsView { status: 'loading' | 'ready' | 'none' | 'error'; meta: JobsMeta | null; jobs: JobSummary[]; complete: boolean }

/** Starts with the jobs already in the page, then loads the rest. */
export function useJobs(everywhere: boolean, attempt: number): JobsView {
  const first = useContext(FirstPageContext)
  const [view, setView] = useState<JobsView>({ status: first ? 'ready' : 'loading', meta: first?.meta ?? null, jobs: first?.jobs ?? [], complete: false })
  useEffect(() => {
    let live = true
    async function run() {
      try {
        const page = first ?? (await load<FirstPage>('first'))
        const local = await loadList('local', page.meta.local.files)
        const more = everywhere ? await loadList('elsewhere', page.meta.elsewhere.files) : []
        const time = (j: JobSummary) => j.postedAt ?? j.firstSeen
        const jobs = more.length ? [...local, ...more].sort((a, b) => (time(a) < time(b) ? 1 : -1)) : local
        if (live) setView({ status: 'ready', meta: page.meta, jobs, complete: true })
      } catch (error) {
        const none = error instanceof Error && error.message === 'HTTP 404' && !first
        if (live) setView((v) => ({ ...v, status: none ? 'none' : 'error' }))
      }
    }
    void run()
    return () => { live = false }
  }, [first, everywhere, attempt])
  return view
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
