import { pointsCovered, type Interview } from '@prologue/core'
import { followUpText } from '@prologue/role-packs'
import { findSkills, skillName } from '@prologue/skills'
import { withIncluded } from '@prologue/skills/names'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { JobCard } from './JobCard.tsx'
import { useJobs } from './jobs-data.ts'
import { act } from './practice.ts'
import { edit } from './ProfilePanel.tsx'
import { useMatch, useSetup } from './profile.ts'
import { parseRoute, pathTo } from './routes.ts'
import { useTracker } from './tracker.ts'

function FittingJobs() {
  const { t } = useTranslation('practice')
  const { language } = parseRoute(useLocation().pathname)
  const { jobs, complete } = useJobs(false, 0)
  const { entries } = useTracker()
  const match = useMatch()
  const [now] = useState(Date.now)
  // The list is already latest first.
  const fitting = useMemo(() => (match ? jobs.filter((j) => !entries[j.id]?.hidden && match(j).fit === 'good').slice(0, 3) : []), [jobs, entries, match])
  if (match && !complete) return null
  return (
    <section className="mt-12">
      <h2>{t('jobs')}</h2>
      {!match ? <p className="mt-2 text-quiet">{t('jobsProfile')}</p> : fitting.length ? (
        <ul className="-mx-4 mt-2">{fitting.map((job) => <JobCard key={job.id} job={job} match={match(job)} isNew={false} now={now} language={language} search="" selected={false} />)}</ul>
      ) : <p className="mt-2 text-quiet">{t('jobsNone')}</p>}
      <Link className="button mt-4" to={pathTo(language, match ? 'home' : 'profile')}>{t(match ? 'jobsAll' : 'toProfile')}</Link>
    </section>
  )
}

/** Looking back at an interview. The person checks their own answers. Nothing here is a score. */
export function Review({ interview, leave, done }: { interview: Interview; leave: string; done: () => void }) {
  const { t } = useTranslation('practice')
  const { id, turns, covered, note, ended } = interview
  const { profile } = useSetup().value
  const [text, setText] = useState(note)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0) }, [])
  const answered = interview.questions.filter((q) => turns.some((turn) => turn.question === q.id))
  const count = pointsCovered(interview)
  const open = answered.flatMap((q) => q.points.filter((_, i) => !covered[q.id]?.includes(i)))
  const spoken = useMemo(() => {
    const known = withIncluded(profile.skills)
    return findSkills(turns.map((turn) => turn.text).join('\n')).filter((s) => !known.includes(s))
  }, [turns, profile.skills])
  return (
    <div className="mx-auto max-w-3xl">
      <h1 ref={heading} tabIndex={-1} className="outline-none">{t(ended === 'time' ? 'doneTime' : 'done')}</h1>
      <p className="mt-3 text-lg text-quiet">{t(answered.length ? 'doneBody' : 'nothing')}</p>
      <p className="mt-2 text-quiet">{t('notJudged')}</p>

      {answered.map((q) => (
        <section key={q.id} className="mt-8 rounded-[28px] border border-line p-5 sm:p-7">
          <h2 lang="en">{q.text}</h2>
          {turns.map((turn, i) => turn.question === q.id && (
            <div key={i} className="mt-4">
              {turn.follow && <p lang="en" className="mb-2 font-medium">{followUpText(turn.follow, i)}</p>}
              <p className="rounded-[22px] rounded-tl-md bg-soft px-5 py-3 break-words whitespace-pre-wrap">{turn.text}</p>
            </div>
          ))}
          {q.points.length > 0 && (
            <fieldset className="mt-6">
              <legend className="font-medium">{t('checklist')}</legend>
              {q.points.map((point, i) => (
                <label key={point} lang="en" className="flex min-h-11 items-start gap-3 py-2">
                  <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-ink" checked={covered[q.id]?.includes(i) ?? false} onChange={() => act(id, { type: 'cover', question: q.id, point: i })} />{point}
                </label>
              ))}
            </fieldset>
          )}
        </section>
      ))}

      {count.of > 0 && (
        <section className="mt-8 rounded-[28px] bg-mint p-5 text-on-mint sm:p-7">
          <h2>{t('nextHeading')}</h2>
          <p role="status" className="mt-2">{t('ticked', count)}</p>
          {open.length ? <>
            <p className="mt-2">{t('nextBody')}</p>
            <ul lang="en" className="mt-2 list-disc pl-5">{open.slice(0, 3).map((p, i) => <li key={i} className="py-0.5">{p}</li>)}</ul>
          </> : <p className="mt-2">{t('allTicked')}</p>}
          <label className="mt-5 block font-medium" htmlFor="note">{t('note')}</label>
          <textarea id="note" value={text} rows={3} maxLength={2000} placeholder={t('notePlaceholder')} onChange={(e) => { setText(e.target.value); act(id, { type: 'note', text: e.target.value }) }}
            className="mt-2 block w-full rounded-[20px] border border-field bg-sheet p-4 text-ink placeholder:text-quiet" />
        </section>
      )}

      {spoken.length > 0 && (
        <section className="mt-8">
          <h2>{t('spoken')}</h2>
          <p className="mt-3 flex flex-wrap gap-2">{spoken.map((s) => <button key={s} type="button" className="chip" onClick={() => edit({ skills: [...profile.skills, s] })}>{t('addSkill', { skill: skillName(s) })}</button>)}</p>
        </section>
      )}
      <FittingJobs />
      <button type="button" className="button-main mt-10" onClick={done}>{leave}</button>
    </div>
  )
}
