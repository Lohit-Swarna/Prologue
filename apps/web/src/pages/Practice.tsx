import { joinSpeech, languageNames, personStages, targetRoles, type Interview } from '@prologue/core'
import { AiRefused, hasAi, hasOnlineVoice, openSession, type Refused } from '../ai.ts'
import { MAX_SKILLS, planQuestions } from '@prologue/role-packs'
import type { JobSummary } from '@prologue/jobs/types'
import { skillName } from '@prologue/skills'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { InterviewRoom } from '../InterviewRoom.tsx'
import { begin, choose, finishReview, pastStore, practiceStore } from '../practice.ts'
import { edit, Pick } from '../ProfilePanel.tsx'
import { useSetup } from '../profile.ts'
import { Review } from '../Review.tsx'
import { useJobs } from '../jobs-data.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { useTracker } from '../tracker.ts'
import { SkillAdder } from '../SkillAdder.tsx'
import { hasRecordings, useCanSpeak } from '../speaker.ts'
import { useHearing, voice, voiceSupported } from '../voice.ts'
import { VoiceInput } from '../VoiceInput.tsx'
import { suggestedSkills } from '../suggested-skills.ts'
import { Icon } from '../icons.tsx'

function Start({ past, open, job }: { past: Interview[]; open: (id: string) => void; /** The job to practise for, when they came from one. */ job: JobSummary | null }) {
  const { t, i18n } = useTranslation('practice')
  const { language } = parseRoute(useLocation().pathname)
  const { profile } = useSetup().value
  const { prefs } = practiceStore.use().value
  const canSpeak = useCanSpeak()
  const answersIn = prefs.own ? language : 'en'
  useEffect(() => voice.expect(answersIn), [answersIn])
  const [chosen, setChosen] = useState<string[] | null>(null)
  const [asked, setAsked] = useState(false)
  const [heard, setHeard] = useState('')
  useHearing((text) => setHeard((before) => joinSpeech(before, text)))
  const most = MAX_SKILLS[prefs.length]
  // Skills that suit the role come first, so the ones chosen for the person make sense.
  const usual = suggestedSkills[profile.role ?? 'any']
  // For a job, its own skills come first: what they know of them, then what they still miss.
  const forJob = job ? [...job.skills.filter((s) => profile.skills.includes(s)), ...job.skills.filter((s) => !profile.skills.includes(s))] : []
  const offered = job && forJob.length ? forJob : [...usual.filter((s) => profile.skills.includes(s)), ...profile.skills.filter((s) => !usual.includes(s))]
  const skills = (chosen?.filter((s) => offered.includes(s)) ?? offered).slice(0, most)
  const toggle = (id: string) => setChosen(skills.includes(id) ? skills.filter((s) => s !== id) : [id, ...skills].slice(0, most))
  // A job changes this practice only, and not the profile.
  const [about, setAbout] = useState({ stage: job?.stage ?? profile.stage, role: (job && targetRoles.find((r) => r === job.role)) ?? profile.role })
  const { stage, role } = job ? about : profile
  const change = (part: Partial<typeof about>) => { if (job) setAbout({ ...about, ...part }); else edit(part) }
  const ai = hasAi && prefs.ai
  const online = hasOnlineVoice && voiceSupported && prefs.online
  // Asked each time, and not remembered.
  const [agreed, setAgreed] = useState(false)
  const [opening, setOpening] = useState(false)
  const [refused, setRefused] = useState<Refused | null>(null)
  const leaving = useRef<AbortController | null>(null)
  useEffect(() => () => leaving.current?.abort(), [])
  const start = async (withAi: boolean, withVoice: boolean) => {
    if (!stage || !role || (withVoice && !agreed)) { setAsked(true); return }
    const seen = past.flatMap((p) => p.questions.map((q) => q.id))
    const questions = planQuestions({ stage, role, length: prefs.length, seen, skills: skills.map((id) => ({ id, name: skillName(id) })) })
    let session: string | null = null
    if (withAi || withVoice) {
      const { signal } = (leaving.current = new AbortController())
      setOpening(true)
      setRefused(null)
      try {
        session = await openSession({ stage, role, length: prefs.length, questions: questions.filter((q) => q.kind !== 'warmup').map((q) => q.id) }, signal)
      } catch (e) {
        if (!signal.aborted) { setOpening(false); setRefused(e instanceof AiRefused ? e.why : 'failed') }
        return
      }
      if (signal.aborted) return
    }
    voice.drop()
    begin({ answersIn, length: prefs.length, extraTime: prefs.extraTime, stage, role, questions, session: withAi ? session : null, voice: withVoice ? session : null })
  }
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' })
  return (
    <div className="mx-auto max-w-3xl">
      <h1>{t('heading')}</h1>
      <p className="mt-3 text-lg text-quiet">{t(hasAi ? 'ai.intro' : 'intro')}</p>
      {job && <div className="mt-5 flex flex-wrap items-center gap-4 rounded-[24px] bg-mint p-5 text-on-mint"><p className="min-w-0 flex-1 basis-52 break-words">{t('forJob', { title: job.title, company: job.company })}</p><Link to={pathTo(language, 'practice')} replace className="link">{t('withoutJob')}</Link></div>}
      <p className="mt-4 flex items-start gap-2.5"><Icon name="privacy" /><span>{ai || !online ? t(ai ? 'ai.private' : 'private') : ''}{online && ` ${t('voice.private')}`}{language !== 'en' && ` ${t('language')}`}</span></p>

      {hasAi && (
        <fieldset className="mt-9">
          <legend className="font-display text-2xl">{t('ai.who')}</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {([false, true] as const).map((on) => (
              <label key={String(on)} className="relative rounded-[24px] border border-line p-5 transition-colors duration-150 hover:border-field has-checked:border-ink has-checked:bg-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
                <input type="radio" name="who" className="sr-only" checked={prefs.ai === on} onChange={() => { choose({ ai: on }); setRefused(null) }} />
                <span className="block text-lg font-semibold">{t(on ? 'ai.on' : 'ai.off')}</span><span className="text-quiet">{t(on ? 'ai.onBody' : 'ai.offBody')}</span>
              </label>
            ))}
          </div>
          {ai && <div className="mt-3 rounded-[24px] bg-soft p-5"><p className="font-medium">{t('ai.whereTitle')}</p><ul className="mt-1 list-disc pl-5">{(['here', 'sent', 'notSent', 'kept', 'counted'] as const).map((k) => <li key={k} className="py-0.5">{t(`ai.where.${k}`)}</li>)}</ul></div>}
        </fieldset>
      )}

      <fieldset className="mt-9">
        <legend className="font-display text-2xl">{t('length')}</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(['short', 'full'] as const).map((name) => (
            <label key={name} className="relative rounded-[24px] border border-line p-5 transition-colors duration-150 hover:border-field has-checked:border-ink has-checked:bg-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
              <input type="radio" name="length" className="sr-only" checked={prefs.length === name} onChange={() => choose({ length: name })} />
              <span className="block text-lg font-semibold">{t(name)}</span><span className="text-quiet">{t(`${name}Body`)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="mt-9">
        <h2>{t('about')}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Pick label={t('profile:labels.stage')} value={stage ?? ''} none={t('profile:empty')} options={personStages.map((s) => [s, t(`profile:stages.${s}`)])} choose={(v) => change({ stage: personStages.find((s) => s === v) ?? null })} />
          <Pick label={t('profile:labels.role')} value={role ?? ''} none={t('profile:empty')} options={targetRoles.map((r) => [r, t(`profile:roles.${r}`)])} choose={(v) => change({ role: targetRoles.find((r) => r === v) ?? null })} />
        </div>
      </section>

      <fieldset className="mt-9">
        <legend className="font-display text-2xl">{t('skills')}</legend>
        <p className="mt-1 text-quiet">{offered.length ? t(prefs.length === 'short' ? 'skillsShort' : 'skillsFull') : t('noSkills')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {offered.map((s) => <label key={s} className="chip"><input type="checkbox" className="sr-only" checked={skills.includes(s)} onChange={() => toggle(s)} />{skillName(s)}</label>)}
        </div>
        <div className="mt-3 max-w-sm"><SkillAdder chosen={job ? offered : profile.skills} add={(id) => { if (!job || !offered.includes(id)) edit({ skills: [...profile.skills, id] }); setChosen([id, ...skills].slice(0, most)) }} /></div>
      </fieldset>

      <fieldset className="mt-9">
        <legend className="font-display text-2xl">{t('options')}</legend>
        {language !== 'en' && <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-ink" checked={prefs.own} onChange={() => choose({ own: !prefs.own })} />{t('own', { language: languageNames[language].own })}</label>}
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-ink" checked={prefs.extraTime} onChange={() => choose({ extraTime: !prefs.extraTime })} />{t('extraTime')}</label>
        {canSpeak && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-ink" checked={prefs.aloud} onChange={() => choose({ aloud: !prefs.aloud })} />{t('aloud')}</label>}
        {hasRecordings && <p className="text-sm text-quiet">{t('voice.recorded')}</p>}
      </fieldset>

      {voiceSupported && (
        <section className="mt-9">
          <h2>{t('voice.heading')}</h2>
          {hasOnlineVoice && (
            <fieldset className="mt-2 mb-5">
              <legend className="font-medium">{t('voice.where')}</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {([false, true] as const).map((on) => (
                  <label key={String(on)} className="relative rounded-[24px] border border-line p-5 transition-colors duration-150 hover:border-field has-checked:border-ink has-checked:bg-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
                    <input type="radio" name="voice" className="sr-only" checked={prefs.online === on} onChange={() => { voice.drop(); choose({ online: on }); setAgreed(false); setRefused(null) }} />
                    <span className="block text-lg font-semibold">{t(on ? 'voice.online' : 'voice.device')}</span><span className="text-quiet">{t(on ? 'voice.onlineBody' : 'voice.deviceBody', { size: Math.round(__SPEECH_BYTES__ / 1e6) })}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {online
            ? <div className="rounded-[24px] bg-soft p-5"><p>{t('voice.sent')} {t('ai.where.counted')}</p><label className="mt-2 flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 shrink-0 accent-ink" checked={agreed} onChange={() => setAgreed(!agreed)} />{t('voice.adult')}</label></div>
            : <><p className="mt-1 mb-3 text-quiet">{t('voice.body')}</p><VoiceInput /></>}
          {heard && <p className="mt-3 rounded-[22px] bg-soft px-5 py-3 break-words" role="status"><span className="text-quiet">{t('voice.heard')}: </span>{heard}</p>}
        </section>
      )}

      <button type="button" className="button-main mt-8 min-h-13 px-10 text-lg" disabled={opening} onClick={() => void start(ai, online)}>{t(opening ? 'ai.opening' : 'start')}</button>
      <div role="alert" className="empty:hidden">
        {refused && <div className="mt-4 rounded-[24px] bg-dawn p-5 text-on-dawn"><p>{t(`ai.refused.${refused}`)}</p><button type="button" className="button mt-3" onClick={() => void start(false, false)}>{t('ai.guided')}</button></div>}
      </div>
      <p role="alert" className="mt-3">{!asked ? '' : !stage || !role ? t('needAbout') : online && !agreed ? t('voice.needAdult') : ''}</p>

      {past.length > 0 && (
        <section className="mt-10 border-t border-line pt-8">
          <h2>{t('past')}</h2>
          <ul className="mt-3 grid gap-2">
            {past.map((p) => (
              <li key={p.id}><button type="button" onClick={() => open(p.id)} className="flex min-h-14 w-full flex-wrap items-center justify-between gap-x-4 rounded-[20px] bg-soft px-5 py-3 text-left hover:bg-line">
                <span className="font-medium">{t('pastItem', { role: t(`profile:roles.${p.role}`), date: date.format(new Date(p.startedAt)) })}</span>
                <span className="text-quiet">{t(p.length)}</span>
              </button></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export default function Practice() {
  const { t } = useTranslation('practice')
  const practice = practiceStore.use()
  const past = pastStore.use()
  const profile = useSetup()
  const [opened, open] = useState<string | null>(null)
  const wanted = new URLSearchParams(useLocation().search).get('job')
  const { entries } = useTracker()
  const jobs = useJobs(wanted ? 'all' : null, 0)
  const job = wanted ? (jobs.jobs.find((j) => j.id === wanted) ?? entries[wanted]?.job ?? null) : null
  useEffect(() => () => void voice.release(), [])
  if (!practice.ready || !past.ready || !profile.ready) return null
  const { current } = practice.value
  const earlier = past.value.find((p) => p.id === opened)
  return (
    <>
      {practice.saving === 'failed' && <p role="alert" className="mx-auto mb-6 max-w-3xl rounded-2xl bg-dawn px-4 py-3 text-on-dawn">{t('notSaved')}</p>}
      {current?.phase === 'review' ? <Review key={current.id} interview={current} leave={t('again')} done={() => void finishReview(current)} />
        : current ? <InterviewRoom key={current.id} interview={current} aloud={practice.value.prefs.aloud} />
          : earlier ? <Review key={earlier.id} interview={earlier} leave={t('back')} done={() => open(null)} />
            : wanted && !job && jobs.status === 'loading' ? <p role="status" className="p-8 text-quiet">{t('translation:loading')}</p>
              : <Start key={job?.id} past={past.value} open={open} job={job} />}
    </>
  )
}
