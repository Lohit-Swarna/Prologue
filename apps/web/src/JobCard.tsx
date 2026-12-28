import type { Match } from '@prologue/core'
import type { JobSummary } from '@prologue/jobs/types'
import { skillName } from '@prologue/skills/names'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { FitLine, FitTag } from './Fit.tsx'
import { Icon } from './icons.tsx'
import type { Language } from '@prologue/core'
import { pathToJob } from './routes.ts'
import { track, useTracker } from './tracker.ts'
import { when } from './when.ts'

export function CompanyTile({ name, large = false }: { name: string; large?: boolean }) {
  const hue = [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 8
  return (
    <span aria-hidden="true" className={`tile hue-${hue} grid shrink-0 place-items-center font-display ${large ? 'size-16 rounded-2xl text-3xl' : 'size-12 rounded-[14px] text-xl'}`}>
      {name.charAt(0)}
    </span>
  )
}

export function SaveButton({ job, withLabel = false }: { job: JobSummary; withLabel?: boolean }) {
  const { t } = useTranslation()
  const state = useTracker().entries[job.id]?.state ?? null
  const label = state ? t(`saved.states.${state}`) : t('jobs.save')
  return (
    <button type="button" aria-pressed={state !== null} aria-label={`${label}: ${job.title}`}
      onClick={() => void track(job, { state: state ? null : 'saved' })}
      className={withLabel ? 'button' : 'tap relative z-10 justify-center rounded-full text-quiet transition-colors hover:bg-soft hover:text-ink aria-pressed:text-ink'}>
      <Icon name="saved" filled={state !== null} />{withLabel && label}
    </button>
  )
}

export function JobCard({ job, isNew, now, language, search, selected, match, why = false }: {
  job: JobSummary; match: Match | null; /** Says why the job fits, in place of its skills. */ why?: boolean; isNew: boolean; now: number | null; language: Language; search: string; selected: boolean
}) {
  const { t } = useTranslation()
  const age = when(job.postedAt ?? job.firstSeen, now, language)
  const shown = why ? [] : (match ? [...match.matching, ...match.missing] : job.skills).slice(0, 4)
  return (
    <li className={`relative flex gap-4 rounded-[20px] p-4 transition-colors duration-150 has-[a:focus-visible]:outline-2 ${selected ? 'bg-soft' : 'hover:bg-soft'}`}>
      <CompanyTile name={job.company} />
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px]/snug font-semibold">
          <Link to={{ pathname: pathToJob(language, job.id), search }} aria-current={selected || undefined}
            className="outline-none after:absolute after:inset-0 after:rounded-[20px]">{job.title}</Link>
          {isNew && <span className="ml-2 inline-block rounded-full bg-dawn px-2 align-[2px] text-sm font-medium text-on-dawn">{t('jobs.new')}</span>}
        </h3>
        <p className="mt-0.5 text-quiet">
          <span className="text-ink">{job.company}</span>, {job.places.slice(0, 2).join(' / ') || (job.remote ? t('jobs.remote') : t('jobs.noPlace'))}
          {job.places.length > 2 && ` +${job.places.length - 2}`}
        </p>
        {why && match && <p className="mt-1.5"><FitLine match={match} /></p>}
        <p className="mt-2 flex flex-wrap gap-1.5">
          {match && !why && <FitTag match={match} />}
          <span className={job.stage ? 'stage' : 'tag'}>{job.stage ? t(`jobs.${job.stage}`) : t('jobs.noStage')}</span>
          {job.pay && <span className="tag">{job.pay}</span>}
          {shown.map((s) => <span key={s} className="tag">{skillName(s)}</span>)}
          {!why && job.skills.length > shown.length && <span className="tag">+{job.skills.length - shown.length}</span>}
        </p>
        <p className="mt-2 text-sm text-quiet sm:hidden" suppressHydrationWarning>{t(job.postedAt ? 'jobs.posted' : 'jobs.found', { when: age })}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between">
        <SaveButton job={job} />
        <p className="max-sm:hidden text-sm text-quiet" suppressHydrationWarning>{t(job.postedAt ? 'jobs.posted' : 'jobs.found', { when: age })}</p>
      </div>
    </li>
  )
}
