import { byBestMatch, drawnFor, filterJobs, filtersToRelax, noFilters, readFilters, relaxed, writeFilters, type Filters } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import { Mascot } from '../icons.tsx'
import { countryNames, useHome } from '../country.ts'
import { JobCard } from '../JobCard.tsx'
import { JobDetails } from '../JobDetails.tsx'
import { useJobs } from '../jobs-data.ts'
import { useMatch } from '../profile.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { Search } from '../Search.tsx'
import { previousVisit } from '../storage.ts'
import { useTracker } from '../tracker.ts'
import { useNow, when } from '../when.ts'
import { withTexts } from '../with-texts.ts'

const EmailCard = __NEWSLETTER_URL__ ? withTexts(() => import('../EmailCard.tsx')) : null
const STEP = 25
/** With fewer jobs than this in a country, the page says so. */
const FEW = 25
const STALE = 3 * 60 * 60 * 1000

export function Home() {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { language, jobId } = parseRoute(pathname)
  const now = useNow()
  // The prerendered page has no filters, so the first render must not either.
  const started = now !== null
  const filters = useMemo(() => (started ? readFilters(new URLSearchParams(search)) : noFilters), [started, search])
  const match = useMatch()
  const best = started && match !== null && new URLSearchParams(search).get('sort') === 'match'
  const [attempt, setAttempt] = useState(0)
  const [visit, setVisit] = useState<string | null>(null)
  const [limit, setLimit] = useState({ search: '', count: STEP })
  const { entries } = useTracker()
  const country = useHome()
  const wider = filters.place === 'anywhere' || filters.place === 'remote'
  const view = useJobs(country && wider ? 'all' : country, attempt)
  // A linked job may be one that is not in this country's list.
  const wide = useJobs(jobId && country ? (view.complete && view.jobs.some((j) => j.id === jobId) ? country : 'all') : null, attempt)
  useEffect(() => { const timer = setTimeout(() => setVisit(previousVisit(Date.now()))); return () => clearTimeout(timer) }, [])

  const home = pathTo(language, 'home')
  const show = (f: Filters, byMatch: boolean) => {
    const params = writeFilters(f)
    if (byMatch) params.set('sort', 'match')
    void navigate({ pathname: home, search: params.toString() }, { replace: true, preventScrollReset: true })
  }
  const change = (f: Filters) => show(f, best)
  const visible = useMemo(() => view.jobs.filter((j) => !entries[j.id]?.hidden), [view.jobs, entries])
  const found = useMemo(() => {
    const jobs = filterJobs(visible, filters, now ?? 0, skillName, country ?? drawnFor)
    return best && match ? byBestMatch(jobs, match, now ?? 0) : jobs
  }, [visible, filters, now, best, match, country])
  const count = limit.search === search ? limit.count : STEP
  const filtered = filters !== noFilters && writeFilters(filters).size > 0
  // Until every job has loaded, the total comes from the data itself.
  const total = view.complete || filtered ? found.length : view.count
  const relax = view.complete && !found.length ? filtersToRelax(visible, filters, now ?? 0, skillName, country ?? drawnFor) : null
  // "Include jobs without pay and include older jobs"
  const actions = (names: (keyof Filters)[]) => new Intl.ListFormat(language).format(
    names.map((name) => t(`jobs.relax.${name}`)).map((text, i) => (i ? text.charAt(0).toLowerCase() + text.slice(1) : text)))
  const opened = jobId ? (wide.jobs.find((j) => j.id === jobId) ?? entries[jobId]?.job) : undefined
  const stale = now !== null && view.meta !== null && now - Date.parse(view.meta.updatedAt) > STALE

  return (
    <>
      <div className={jobId ? 'max-lg:hidden' : ''}>
        {!jobId && <div className="flex flex-col items-center text-center sm:pt-12">
          <span className="max-sm:hidden"><Mascot size={56} /></span>
          <h1 className="sm:mt-5">{t('home.heading')}</h1>
          <p className="mt-3 text-lg text-quiet">{t('home.intro')}</p>
        </div>}
        <Search country={country} filters={filters} change={change} compact={jobId !== null} ready={started} />
      </div>
      <div className={`mx-auto grid gap-6 ${jobId ? 'lg:mt-8 lg:grid-cols-[1fr_1.05fr]' : 'mt-8 max-w-4xl sm:mt-10'}`}>
        <section aria-labelledby="list" className={jobId ? 'max-lg:hidden' : ''}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-4">
            <h2 id="list">{t(best ? 'match.heading' : 'jobs.heading')}</h2>
            {view.meta && <p className={`text-sm text-quiet ${country ? '' : 'drawn'}`}><span role="status">{t('jobs.count', { count: total })}</span>{language === 'ja' ? '。' : '. '}<span suppressHydrationWarning>{t('jobs.updated', { when: when(view.meta.updatedAt, now, language) })}</span></p>}
          </div>
          {started && (match ? (
            <fieldset className="mx-4 mt-3 flex gap-2">
              <legend className="sr-only">{t('match.sort')}</legend>
              {([false, true]).map((byMatch) => (
                <label key={String(byMatch)} className="chip"><input type="radio" name="sort" className="sr-only" checked={best === byMatch} onChange={() => show(filters, byMatch)} />{t(byMatch ? 'match.best' : 'match.latest')}</label>
              ))}
            </fieldset>
          ) : <p className="flex flex-wrap gap-x-6 px-4"><Link to={pathTo(language, 'profile')} className="link">{t('match.invite')}</Link><Link to={pathTo(language, 'practice')} className="link">{t('match.practise')}</Link></p>)}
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
          {view.complete && !found.length && (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <p className="font-display text-2xl">{t('jobs.emptyTitle')}</p>
              <p className="mt-1 text-quiet">{t('jobs.emptyBody')}</p>
              <button type="button" className="button-main mt-5" onClick={() => change(relax ? relaxed(filters, relax.names) : noFilters)}>
                {relax ? t('jobs.relaxCount', { action: actions(relax.names), count: relax.count }) : t('home.reset')}
              </button>
            </div>
          )}
          {EmailCard && started && <Suspense fallback={null}><EmailCard /></Suspense>}
          {country && view.complete && !wider && view.here < FEW && (
            <div className="mx-4 mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl bg-soft px-4 py-3">
              <p className="min-w-0 flex-1 basis-64">{view.here ? t('jobs.few', { count: view.here, country: countryNames(language, [country])[0]?.[1] }) : t('jobs.noneHere')}</p>
              <button type="button" className="button" onClick={() => change({ ...filters, place: 'remote' })}>{t('jobs.placeRemote')}</button>
            </div>
          )}
          <ul className={`mt-3 ${country ? '' : 'drawn'}`}>
            {found.slice(0, count).map((job) => (
              <JobCard key={job.id} job={job} match={match && match(job)} now={now} language={language} search={search} selected={job.id === jobId} isNew={visit !== null && job.firstSeen > visit} />
            ))}
          </ul>
          {found.length > count && <p className="mt-4 text-center"><button type="button" className="button" onClick={() => setLimit({ search, count: count + STEP })}>{t('jobs.more')}</button></p>}
        </section>
        {jobId && (opened ? <div><JobDetails job={opened} match={match && match(opened)} now={now} language={language} back={{ pathname: home, search }} /></div> : (
          <div className="rounded-[28px] bg-soft p-8" role="status">
            {wide.complete || wide.status !== 'ready' && wide.status !== 'loading'
              ? <><h1 className="text-3xl">{t('jobs.gone')}</h1><p className="mt-1 text-quiet">{t('jobs.goneBody')}</p><Link className="link mt-2" to={{ pathname: home, search }}>{t('jobs.back')}</Link></>
              : t('jobs.loading')}
          </div>
        ))}
      </div>
    </>
  )
}
