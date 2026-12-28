import type { Match } from '@prologue/core'
import type { JobSummary } from '@prologue/jobs/types'
import { skillName } from '@prologue/skills/names'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { FitReasons } from './Fit.tsx'
import { Icon } from './icons.tsx'
import { CompanyTile, SaveButton } from './JobCard.tsx'
import { useDetail } from './jobs-data.ts'
import type { Language } from '@prologue/core'
import { pathTo } from './routes.ts'
import { track, useTracker } from './tracker.ts'
import { when } from './when.ts'

const platforms = { greenhouse: 'Greenhouse', lever: 'Lever', ashby: 'Ashby', smartrecruiters: 'SmartRecruiters', himalayas: 'Himalayas' }

export default function JobDetails({ job, now, language, back, match }: { match: Match | null; job: JobSummary; now: number | null; language: Language; back: { pathname: string; search: string } }) {
  const { t } = useTranslation()
  const { status, detail } = useDetail(job.id)
  const saved = useTracker().entries[job.id]
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [job.id])
  const url = detail?.url ?? saved?.url
  const site = platforms[job.source]
  // Himalayas lists other companies' jobs. Its terms ask that applying goes through it, and that it is named with a link.
  const direct = job.source !== 'himalayas'
  return (
    <article aria-label={t('jobs.open')} className="rounded-[28px] bg-sheet p-5 shadow-float sm:p-8 lg:sticky lg:top-3 lg:max-h-[calc(100dvh-1.5rem)] lg:overflow-y-auto">
      <div className="flex items-start justify-between">
        <CompanyTile name={job.company} large />
        <Link to={back} className="tap justify-center rounded-full bg-soft" aria-label={t('jobs.close')}><Icon name="close" /></Link>
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-5 text-[2rem]/[1.12] outline-none">{job.title}</h1>
      <p className="mt-2 text-lg">{job.company}</p>
      <p className="text-quiet">{job.places.join(' / ') || t('jobs.noPlace')}</p>
      <p className="mt-4 flex flex-wrap gap-1.5">
        <span className={job.stage ? 'stage' : 'tag'}>{job.stage ? t(`jobs.${job.stage}`) : t('jobs.noStage')}</span>
        {job.remote && <span className="tag">{t('jobs.remote')}</span>}
        {job.pay && <span className="tag">{job.pay}</span>}
        <span className="tag">{t(job.postedAt ? 'jobs.posted' : 'jobs.found', { when: when(job.postedAt ?? job.firstSeen, now, language) })}</span>
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {url && <a href={url} target="_blank" rel="noopener noreferrer" className="button-main">{direct ? t('jobs.apply') : t('jobs.applyOn', { site })}<Icon name="out" /></a>}
        <Link to={{ pathname: pathTo(language, 'practice'), search: `job=${encodeURIComponent(job.id)}` }} className="button"><Icon name="practice" />{t('jobs.practise')}</Link>
        <SaveButton job={job} withLabel />
        <button type="button" className="button" onClick={() => void track(job, { hidden: !saved?.hidden })}><Icon name="hide" />{saved?.hidden ? t('jobs.undo') : t('jobs.hide')}</button>
      </div>
      <p role="status" className="mt-2 text-quiet empty:hidden">{saved?.hidden ? t('jobs.hiddenNote') : ''}</p>
      {!direct && <p className="mt-4 rounded-[20px] bg-dawn px-5 py-3 text-on-dawn">{t('jobs.careful')}</p>}
      {match && <FitReasons match={match} />}
      <h2 className="mt-8 font-sans text-base font-semibold tracking-normal">{t('jobs.skills')}</h2>
      {job.skills.length ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">{job.skills.map((s) => <li key={s} className="tag text-base">{skillName(s)}</li>)}</ul>
      ) : <p className="mt-1 text-quiet">{t('jobs.noSkills')}</p>}
      <h2 className="mt-8 font-sans text-base font-semibold tracking-normal">{t('jobs.extract')}</h2>
      {status === 'loading' && <p className="mt-2 h-28 animate-pulse rounded-2xl bg-soft"><span className="sr-only">{t('jobs.loading')}</span></p>}
      {status === 'error' && <p className="mt-1">{t('jobs.detailError')}</p>}
      {detail && <><p className="mt-1 max-w-[62ch] break-words text-quiet" lang="en">{detail.extract}</p>
        <a className="link" href={detail.url} target="_blank" rel="noopener noreferrer">{direct ? t('jobs.original') : t('jobs.originalOn', { site })}</a></>}
      <p className="mt-6 border-t border-line pt-4 text-sm text-quiet">{direct ? t('jobs.source', { company: job.company, platform: site }) : <>{t('jobs.listed')} <a className="underline" href="https://himalayas.app" target="_blank" rel="noopener noreferrer">{site}</a></>}</p>
    </article>
  )
}
