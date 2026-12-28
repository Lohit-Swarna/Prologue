import { byAge, canMatch, drawnFor, filterJobs, filtersToRelax, jobsFor, noFilters, notTooOld, readFilters, relaxed, writeFilters, type Filters } from '@prologue/core'
import type { JobSummary } from '@prologue/jobs/types'
import { skillName } from '@prologue/skills/names'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import { Icon } from '../icons.tsx'
import { countryNames, useHome } from '../country.ts'
import { JobCard } from '../JobCard.tsx'
import { useJobs } from '../jobs-data.ts'
import { useMatch, useSetup } from '../profile.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { Search } from '../Search.tsx'
import { previousVisit } from '../storage.ts'
import { useTracker } from '../tracker.ts'
import { useNow, when } from '../when.ts'
import { withTexts } from '../with-texts.ts'

const EmailCard = __NEWSLETTER_URL__ ? withTexts(() => import('../EmailCard.tsx')) : null
// Loaded when a job is opened, to keep the first page small.
const JobDetails = withTexts(() => import('../JobDetails.tsx'))
const STEP = 25
/** Their own jobs come a few at a time, to be read and not skimmed. */
const FEW_AT_ONCE = 10
const nobody = { good: [], possible: [], nearest: [] }
/** With fewer jobs than this in a country, the page says so. */
const FEW = 25
const STALE = 3 * 60 * 60 * 1000

/** Asks for the newest list, and always says how that went. */
function Refresh({ look }: { look: () => Promise<boolean> }) {
  const { t } = useTranslation()
  const [state, setState] = useState<'' | 'looking' | 'newest' | 'offline'>('')
  const go = () => { setState('looking'); void look().then((ok) => setState(ok ? 'newest' : 'offline')) }
  return (
    <>
      <button type="button" className="button" aria-disabled={state === 'looking'} onClick={() => { if (state !== 'looking') go() }}>
        <span className={state === 'looking' ? 'animate-spin motion-reduce:animate-none' : ''}><Icon name="refresh" /></span>{t('jobs.refresh')}
      </button>
      <p role="status" className="w-full text-sm text-quiet empty:hidden">{state && t(`jobs.${state}`)}</p>
    </>
  )
}

/** All jobs, or on the first page only those that fit someone. An open job is beside the list it came from. */
export function Jobs() {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { language, page, jobId } = parseRoute(pathname)
  const now = useNow()
  // The prerendered page has no filters, so the first render must not either.
  const started = now !== null
  const filters = useMemo(() => (started ? readFilters(new URLSearchParams(search)) : noFilters), [started, search])
  const match = useMatch()
  const { profile } = useSetup().value
  const known = started && canMatch(profile)
  const mine = page === 'home' || (known && new URLSearchParams(search).has('fit'))
  const [attempt, setAttempt] = useState(0)
  const [visit, setVisit] = useState<string | null>(null)
  const [limit, setLimit] = useState({ list: '', count: STEP })
  const { entries } = useTracker()
  const country = useHome()
  const wider = filters.place === 'anywhere' || filters.place === 'remote'
  const view = useJobs(country && wider ? 'all' : country, attempt)
  // A linked job may be one that is not in this country's list.
  const wide = useJobs(jobId && country ? (view.complete && view.jobs.some((j) => j.id === jobId) ? country : 'all') : null, attempt)
  useEffect(() => { const timer = setTimeout(() => setVisit(previousVisit(Date.now()))); return () => clearTimeout(timer) }, [])

  const list = pathTo(language, mine ? 'home' : 'browse')
  const query = writeFilters(filters).toString()
  const change = (f: Filters) => void navigate({ pathname: list, search: writeFilters(f).toString() }, { replace: true, preventScrollReset: true })
  // Drawn ahead of time, the page counts from when the list was made.
  const at = now ?? Date.parse(view.meta?.updatedAt ?? '')
  const visible = useMemo(() => notTooOld(view.jobs, at).filter((j) => !entries[j.id]?.hidden), [view.jobs, entries, at])
  const all = useMemo(() => filterJobs(visible, filters, skillName, country ?? drawnFor), [visible, filters, country])
  const { good, possible, nearest } = useMemo(() => (mine && match ? jobsFor(profile, all, match) : nobody), [mine, match, profile, all])
  const { recent, earlier } = useMemo(() => byAge(mine ? [...good, ...possible] : all, at), [mine, good, possible, all, at])
  const found = [...recent, ...earlier]
  const step = mine ? FEW_AT_ONCE : STEP
  const count = limit.list === list + query ? limit.count : step
  const filtered = filters !== noFilters && writeFilters(filters).size > 0
  const again = (names: (keyof Filters)[]) => { const { recent, earlier } = byAge(filterJobs(visible, relaxed(filters, names), skillName, country ?? drawnFor), at); return recent.length + earlier.length }
  const relax = !mine && view.complete && !found.length ? filtersToRelax(visible, filters, skillName, country ?? drawnFor) : null
  // "Include jobs without pay and include older jobs"
  const actions = (names: (keyof Filters)[]) => new Intl.ListFormat(language).format(
    names.map((name) => t(`jobs.relax.${name}`)).map((text, i) => (i ? text.charAt(0).toLowerCase() + text.slice(1) : text)))
  const opened = jobId ? (wide.jobs.find((j) => j.id === jobId) ?? entries[jobId]?.job) : undefined
  const stale = now !== null && view.meta !== null && now - Date.parse(view.meta.updatedAt) > STALE

  const Title = jobId ? 'h2' : 'h1'
  const cards = (jobs: JobSummary[]) => (
    <ul className={`mt-2 ${country ? '' : 'drawn'}`}>
      {jobs.map((job) => (
        <JobCard key={job.id} job={job} match={match && match(job)} why={mine} now={now} language={language} search={mine ? `${query && `${query}&`}fit=1` : query} selected={job.id === jobId} isNew={visit !== null && job.firstSeen > visit} />
      ))}
    </ul>
  )

  const fits = recent.filter((j) => good.includes(j)).length
  const before = earlier.length > 0 && count > recent.length && <div className={country ? '' : 'drawn'}>
    <h2 className="mt-8 px-4">{t('jobs.earlier')}</h2>
    <p className="mt-1 px-4 text-quiet">{t('jobs.earlierBody')}</p>
    {cards(earlier.slice(0, count - recent.length))}
  </div>

  return (
    <div className={`mx-auto grid gap-6 ${jobId ? 'lg:grid-cols-[1fr_1.05fr]' : 'max-w-3xl'}`}>
      <section aria-labelledby="list" className={`min-w-0 ${jobId ? 'max-lg:hidden' : ''}`}>
        <div className="px-4">
          <Link to={pathTo(language, mine ? 'profile' : 'home')} className="chip"><Icon name={known && !mine ? 'back' : 'profile'} />{t(mine ? 'mine.resume' : known ? 'mine.back' : 'home.upload')}</Link>
          <Title id="list" className="mt-4">{t(mine ? 'mine.heading' : 'jobs.heading')}</Title>
          {view.meta && <p className={`mt-1 text-quiet ${country ? '' : 'drawn'}`}>{view.complete && <><span role="status">{t('jobs.count', { count: found.length })}</span>{language === 'ja' ? '。' : '. '}</>}<span suppressHydrationWarning>{t('jobs.updated', { when: when(view.meta.updatedAt, now, language) })}</span></p>}
          <Search key={list} country={country} filters={filters} change={change} withBox={!mine} ready={started}><Refresh look={view.look} /></Search>
        </div>
          {view.newer && <p role="status" className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mint py-2 pr-2 pl-4 text-on-mint">{t('jobs.newer')}<button type="button" className="button-main" onClick={view.refresh}>{t('jobs.showNewer')}</button></p>}
          {stale && <p className="mx-4 mt-3 rounded-2xl bg-dawn px-4 py-3 text-on-dawn">{t('jobs.stale')}</p>}
          {view.status === 'error' && (
            <div role="alert" className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft p-4">
              <p>{view.jobs.length ? t('jobs.partial') : <><b>{t('jobs.errorTitle')}.</b> {t('jobs.errorBody')}</>}</p>
              <button type="button" className="button" onClick={() => setAttempt(attempt + 1)}>{t('jobs.retry')}</button>
            </div>
          )}
          {view.status === 'loading' && <div role="status" className="mt-3 grid gap-2"><span className="sr-only">{t('jobs.loading')}</span>{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-[20px] bg-soft" />)}</div>}
          {view.status === 'none' && <div className="px-4 py-8"><p className="text-lg font-semibold">{t('jobs.noneTitle')}</p><p className="text-quiet">{t('jobs.noneBody')}</p></div>}
          {view.complete && !found.length && (!mine || filtered) && (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <p className="font-display text-2xl">{t('jobs.emptyTitle')}</p>
              <p className="mt-1 text-quiet">{t('jobs.emptyBody')}</p>
              <button type="button" className="button-main mt-5" onClick={() => change(relax ? relaxed(filters, relax.names) : noFilters)}>
                {relax ? t('jobs.relaxCount', { action: actions(relax.names), count: again(relax.names) }) : t('home.reset')}
              </button>
            </div>
          )}
          {EmailCard && started && <Suspense fallback={null}><EmailCard /></Suspense>}
          {!mine && country && view.complete && !wider && view.here < FEW && (
            <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl bg-soft px-4 py-3">
              <p className="min-w-0 flex-1 basis-64">{view.here ? t('jobs.few', { count: view.here, country: countryNames(language, [country])[0]?.[1] }) : t('jobs.noneHere')}</p>
              <button type="button" className="button" onClick={() => change({ ...filters, place: 'remote' })}>{t('jobs.placeRemote')}</button>
            </div>
          )}
          {!mine && <><h2 className="sr-only">{t('jobs.heading')}</h2>{cards(recent.slice(0, count))}{before}</>}
          {mine && view.complete && <>
            {fits > 0 && <><h2 className="mt-8 px-4">{t('mine.good')}</h2>{cards(recent.slice(0, Math.min(fits, count)))}</>}
            {recent.length > fits && count > fits && <>
              <h2 className="mt-8 px-4">{t('mine.possible')}</h2>
              {!good.length && <p className="mt-1 px-4 text-quiet">{t('mine.noneGood')}</p>}
              {cards(recent.slice(fits, count))}
            </>}
            {before}
            {!found.length && !filtered && <div className="mt-8">
              <div className="mx-4 rounded-[24px] bg-soft p-5"><h2>{t('mine.none')}</h2><p className="mt-1">{t('mine.noneBody')}</p></div>
              {nearest.length > 0 && <><h2 className="mt-8 px-4">{t('mine.nearest')}</h2>{cards(nearest)}</>}
            </div>}
          </>}
          {found.length > count && <p className="mt-4 text-center"><button type="button" className="button" onClick={() => setLimit({ list: list + query, count: count + step })}>{t('jobs.more')}</button></p>}
          {mine && view.complete && found.length <= count && <p className="mt-6 text-center"><Link to={pathTo(language, 'browse')} className="link">{t('mine.all')}</Link></p>}
        </section>
        {jobId && (opened ? <div><Suspense fallback={<p role="status" className="p-8 text-quiet">{t('loading')}</p>}><JobDetails job={opened} match={match && match(opened)} now={now} language={language} back={{ pathname: list, search: query }} /></Suspense></div> : (
          <div className="rounded-[28px] bg-soft p-8" role="status">
            {wide.complete || wide.status !== 'ready' && wide.status !== 'loading'
              ? <><h1 className="text-3xl">{t('jobs.gone')}</h1><p className="mt-1 text-quiet">{t('jobs.goneBody')}</p><Link className="link mt-2" to={{ pathname: list, search: query }}>{t('jobs.back')}</Link></>
              : t('jobs.loading')}
          </div>
        ))}
    </div>
  )
}
