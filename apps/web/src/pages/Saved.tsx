import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { DraftButtons, EventButtons } from '../OpenIn.tsx'
import { extrasStore } from '../extras.ts'
import { Mascot } from '../icons.tsx'
import { CompanyTile } from '../JobCard.tsx'
import { parseRoute, pathTo, pathToJob } from '../routes.ts'
import { trackerStates, type TrackerState } from '../tracked.ts'
import { track, useTracker } from '../tracker.ts'
import { withTexts } from '../with-texts.ts'

const EmailCard = __NEWSLETTER_URL__ ? withTexts(() => import('../EmailCard.tsx')) : null

export default function Saved() {
  const { t } = useTranslation()
  const { language } = parseRoute(useLocation().pathname)
  const { entries, saving } = useTracker()
  const { apps } = extrasStore.use().value
  const all = Object.values(entries).sort((a, b) => b.changed.localeCompare(a.changed))
  const followed = all.filter((e) => e.state)
  const hidden = all.filter((e) => e.hidden)
  return (
    <div className="mx-auto max-w-4xl">
      <h1>{t('saved.heading')}</h1>
      <p className="mt-3 text-lg text-quiet">{t('saved.intro')}</p>
      {saving === 'failed' && <p role="alert" className="mt-4 rounded-2xl bg-dawn px-4 py-3 text-on-dawn">{t('saved.failed')}</p>}
      {!followed.length && (
        <div className="mt-10 flex flex-col items-center rounded-[28px] bg-soft px-6 py-14 text-center">
          <Mascot size={64} />
          <h2 className="mt-4">{t('saved.emptyTitle')}</h2>
          <p className="mt-1 text-quiet">{t('saved.emptyBody')}</p>
          <Link className="button-main mt-5" to={pathTo(language, 'home')}>{t('saved.browse')}</Link>
        </div>
      )}
      <ul className="mt-8 grid gap-3">
        {followed.map(({ job, state }) => (
          <li key={job.id} className="flex flex-wrap items-center gap-4 rounded-[20px] border border-line p-4">
            <CompanyTile name={job.company} />
            <div className="min-w-0 flex-1 basis-48"><Link to={pathToJob(language, job.id)} className="font-semibold hover:underline">{job.title}</Link><p className="text-quiet">{job.company}</p></div>
            <select aria-label={t('saved.state', { title: job.title })} value={state ?? 'saved'} onChange={(e) => void track(job, { state: e.target.value as TrackerState })}
              className="min-h-11 cursor-pointer rounded-full border-r-[12px] border-transparent bg-mint pl-4 text-on-mint">
              {trackerStates.map((s) => <option key={s} value={s} className="bg-sheet text-ink">{t(`saved.states.${s}`)}</option>)}
            </select>
            <button type="button" className="link" aria-label={`${t('saved.remove')}: ${job.title}`} onClick={() => void track(job, { state: null })}>{t('saved.remove')}</button>
            {__EXTRAS__ && apps.length > 0 && (state === 'applied' || state === 'interviewing') && <div className="flex basis-full flex-wrap gap-2 border-t border-line pt-3">
              {state === 'interviewing' && apps.some((a) => a !== 'gmail') && <EventButtons event={{ title: t('chat:interviewAt', { company: job.company }), start: null, minutes: 60, notes: job.title }} />}
              {apps.some((a) => a !== 'calendar') && <DraftButtons draft={{ to: '', subject: t('chat:followUp.subject', { title: job.title }), body: t('chat:followUp.body', { title: job.title, company: job.company }) }} />}
            </div>}
          </li>
        ))}
      </ul>
      {EmailCard && <Suspense fallback={null}><EmailCard /></Suspense>}
      {hidden.length > 0 && (
        <details className="mt-10"><summary className="tap font-semibold">{t('saved.hidden')} ({hidden.length})</summary>
          <ul>{hidden.map(({ job }) => <li key={job.id} className="flex items-center justify-between gap-4 border-t border-line py-1"><span>{job.title}, {job.company}</span>
            <button type="button" className="link shrink-0" aria-label={`${t('saved.unhide')}: ${job.title}`} onClick={() => void track(job, { hidden: false })}>{t('saved.unhide')}</button></li>)}</ul>
        </details>
      )}
    </div>
  )
}
