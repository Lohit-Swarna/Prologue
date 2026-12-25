import { citiesIn, personStages, readCv, targetRoles, type CvProblem, type Setup } from '@prologue/core'
import { findSkills, skillName } from '@prologue/skills'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { countryNames, useHome } from '../country.ts'
import { Icon, Mascot } from '../icons.tsx'
import { useJobs } from '../jobs-data.ts'
import { edit, ProfilePanel, ProfilePlaces, useCityName } from '../ProfilePanel.tsx'
import { send, useMatch, useSetup } from '../profile.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { SkillAdder } from '../SkillAdder.tsx'
import { suggestedSkills } from '../suggested-skills.ts'
import { useTracker } from '../tracker.ts'

const questions = ['stage', 'role', 'skills', 'places'] as const

/** The CV reader is large, so it loads only when someone picks a file. */
async function openCv(file: File) {
  send({ type: 'chooseCv' })
  let problem: CvProblem = 'load'
  try {
    const { CvError, readCvFile } = await import('../cv-file.ts')
    try {
      const facts = readCv(await readCvFile(file), findSkills, new Date())
      send({ type: 'cvRead', name: file.name.slice(0, 120), facts })
      return
    } catch (error) {
      problem = error instanceof CvError ? error.problem : 'broken'
    }
  } catch { /* The reader itself did not load. */ }
  send({ type: 'cvFailed', problem })
}

function FileButton({ children, main = false }: { children: ReactNode; main?: boolean }) {
  return (
    <label className={`${main ? 'button-main' : 'button'} relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
      {children}
      <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only"
        onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void openCv(file) }} />
    </label>
  )
}

function Ask({ children }: { children: ReactNode }) {
  return <div className="flex gap-3 sm:gap-4"><Mascot size={36} /><div className="min-w-0 flex-1 pt-1">{children}</div></div>
}
function Answer({ children, change }: { children: ReactNode; change?: () => void }) {
  const { t } = useTranslation('profile')
  const look = 'max-w-[80%] rounded-[22px] rounded-br-md bg-soft px-5 py-3 text-left break-words'
  return (
    <div className="flex justify-end">
      {change ? <button type="button" className={`${look} min-h-11 hover:bg-line`} onClick={change}>{children}<span className="sr-only">. {t('change')}</span></button>
        : <p className={look}><span className="sr-only">{t('you')}: </span>{children}</p>}
    </div>
  )
}

function Ready({ state }: { state: Setup }) {
  const { t } = useTranslation('profile')
  const { language } = parseRoute(useLocation().pathname)
  const { jobs, complete, status } = useJobs(useHome(), 0)
  const { entries } = useTracker()
  const match = useMatch()
  const counts = useMemo(() => {
    const found = { good: 0, possible: 0, low: 0 }
    if (match) for (const job of jobs) if (!entries[job.id]?.hidden) found[match(job).fit]++
    return found
  }, [jobs, entries, match])
  const home = pathTo(language, 'home')
  if (!state.profile.skills.length || !state.profile.stage) return <p className="mt-2">{t(state.profile.stage ? 'needSkill' : 'needStage')}</p>
  if (!complete) return <p className="mt-2" role="status">{status === 'error' || status === 'none' ? t('jobsFailed') : t('counting')}</p>
  return (
    <div className={`mt-3 rounded-[28px] p-6 ${counts.good ? 'bg-mint text-on-mint' : 'bg-soft'}`} role="status">
      <p className="font-display text-2xl">{counts.good ? t('readyGood', { count: counts.good }) : t('readyNone')}</p>
      {!counts.good && <p className="mt-2">{t('readyNoneBody')}</p>}
      {counts.possible > 0 && <p className="mt-2">{t('readyPossible', { count: counts.possible })}</p>}
      <p className="mt-5 flex flex-wrap gap-2">
        {counts.good + counts.possible > 0 && <Link to={{ pathname: home, search: 'sort=match' }} className="button-main">{t('see')}</Link>}
        <Link to={home} className="button text-ink">{t('browse')}</Link>
        <Link to={pathTo(language, 'practice')} className="button text-ink">{t('practise')}</Link>
      </p>
    </div>
  )
}

function Conversation({ state }: { state: Setup }) {
  const { t } = useTranslation('profile')
  const { step, profile, cv, problem } = state
  const at = step === 'ready' ? questions.length : questions.findIndex((q) => q === step)
  const current = useRef<HTMLHeadingElement>(null)
  const shown = useRef(step)
  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    current.current?.focus({ preventScroll: true })
    current.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [step])

  const next = () => send({ type: 'next' })
  const name = useCityName()
  const { language } = parseRoute(useLocation().pathname)
  const home = useHome()
  const country = home && countryNames(language, [home])[0]?.[1]
  const places = [country ?? t('translation:jobs.otherCountry'), ...citiesIn(home ?? 'other').filter((c) => c !== 'anywhere' && profile.cities.includes(c)).map(name), ...(profile.remote ? [t('cities.remote')] : [])]
  const answers = {
    stage: profile.stage ? t(`stages.${profile.stage}`) : t('notSure'),
    role: profile.role ? t(`roles.${profile.role}`) : t('notSure'),
    skills: profile.skills.length > 4 ? t('skillsAnswer', { count: profile.skills.length }) : profile.skills.map(skillName).join(', ') || t('empty'),
    places: places.join(', '),
  }
  const heading = (now: boolean, text: string) => <h2 ref={now ? current : undefined} tabIndex={-1} className="scroll-mt-16 text-xl outline-none sm:text-2xl">{text}</h2>
  const options = (chosen: string | null, list: [string, string][], choose: (v: string) => void) => (
    <div className="mt-4 flex flex-wrap gap-2">{list.map(([v, name]) => <button key={v} type="button" aria-pressed={chosen === v} className="chip" onClick={() => { choose(v); next() }}>{name}</button>)}</div>
  )
  const offered = [...new Set([...(cv ? Object.keys(cv.from) : []), ...suggestedSkills[profile.role ?? 'any'], ...profile.skills])]
  const controls = {
    stage: () => <>
      {options(profile.stage, personStages.map((s) => [s, t(`stages.${s}`)]), (v) => edit({ stage: personStages.find((s) => s === v) ?? null }))}
      {profile.stage && <button type="button" className="button-main mt-5" onClick={next}>{t('keep')}</button>}
    </>,
    role: () => <>
      {options(profile.role ?? null, targetRoles.map((r) => [r, t(`roles.${r}`)]), (v) => edit({ role: targetRoles.find((r) => r === v) ?? null }))}
      <p className="mt-5 flex flex-wrap gap-2">
        {profile.role && <button type="button" className="button-main" onClick={next}>{t('keep')}</button>}
        <button type="button" className="button" onClick={() => { edit({ role: null }); next() }}>{t('notSure')}</button>
      </p>
    </>,
    skills: () => <>
      <div className="mt-4 flex flex-wrap gap-2">
        {offered.map((s) => <label key={s} className="chip"><input type="checkbox" className="sr-only" checked={profile.skills.includes(s)}
          onChange={() => edit({ skills: profile.skills.includes(s) ? profile.skills.filter((x) => x !== s) : [...profile.skills, s] })} />{skillName(s)}</label>)}
      </div>
      <div className="mt-4 max-w-sm"><SkillAdder chosen={profile.skills} add={(id) => edit({ skills: [...profile.skills, id] })} /></div>
      {profile.skills.length ? <button type="button" className="button-main mt-5" onClick={next}>{t('continue')}</button> : <p className="mt-4 text-quiet">{t('needSkill')}</p>}
    </>,
    places: () => <><div className="mt-4"><ProfilePlaces profile={profile} /></div><button type="button" className="button-main mt-5" onClick={next}>{t('continue')}</button></>,
  }

  return (
    <div className="grid gap-7">
      <Ask>
        {heading(step === 'start', t('start'))}
        {step === 'start' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col items-start rounded-[24px] border border-line p-5"><h3 className="text-lg font-semibold">{t('addCv')}</h3><p className="mt-1 mb-4 text-quiet">{t('addCvBody')}</p><span className="mt-auto"><FileButton main>{t('choose')}</FileButton></span></div>
            <div className="flex flex-col items-start rounded-[24px] border border-line p-5"><h3 className="text-lg font-semibold">{t('pick')}</h3><p className="mt-1 mb-4 text-quiet">{t('pickBody')}</p><button type="button" className="button mt-auto" onClick={() => send({ type: 'typeInstead' })}>{t('answerPick')}</button></div>
          </div>
        )}
      </Ask>
      {step === 'reading' && <Ask>{heading(true, t('reading'))}<div className="mt-4 h-2 max-w-60 animate-pulse rounded-full bg-field" /></Ask>}
      {step === 'problem' && problem && (
        <Ask><div role="alert"><p className="text-lg">{t(`problems.${problem}`)}</p></div>
          <p className="mt-4 flex flex-wrap gap-2"><FileButton main>{t('another')}</FileButton><button type="button" className="button" onClick={() => send({ type: 'typeInstead' })}>{t('typeInstead')}</button></p></Ask>
      )}
      {at >= 0 && <>
        <Answer>{cv ? t('answerCv', { name: cv.name }) : t('answerPick')}</Answer>
        {cv && <Ask><p>{Object.keys(cv.from).length ? t('found', { count: Object.keys(cv.from).length }) : t('foundNone')}</p></Ask>}
        {questions.slice(0, at + 1).map((q, i) => (
          <div key={q} className="grid gap-7">
            <Ask>{heading(i === at, t(q))}{i === at && controls[q]()}</Ask>
            {i < at && <Answer change={() => send({ type: 'goTo', step: q })}>{answers[q]}</Answer>}
          </div>
        ))}
        {step === 'ready' && <Ask>{heading(true, t('ready'))}<Ready state={state} />
          <button type="button" className="link mt-4" onClick={() => send({ type: 'goTo', step: 'start' })}>{t('again')}</button></Ask>}
      </>}
    </div>
  )
}

export default function Profile() {
  const { t } = useTranslation('profile')
  const { value: state, ready, saving } = useSetup()
  const sheet = useRef<HTMLDialogElement>(null)
  return (
    <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[1fr_22rem] lg:gap-10">
      <div className="px-2 max-lg:pb-20">
        <h1>{t('heading')}</h1>
        <p className="mt-3 mb-9 text-lg text-quiet">{t('intro')}</p>
        {saving === 'failed' && <p role="alert" className="mb-6 rounded-2xl bg-dawn px-4 py-3 text-on-dawn">{t('failed')}</p>}
        {ready && <Conversation state={state} />}
      </div>
      <aside aria-label={t('panel')} className="max-lg:hidden"><div className="sticky top-8 max-h-[calc(100dvh-4rem)] overflow-y-auto rounded-[28px] border border-line p-6">{ready && <ProfilePanel state={state} />}</div></aside>
      <button type="button" className="fixed inset-x-3 bottom-[5.75rem] z-10 flex min-h-12 items-center justify-between rounded-[20px] border border-line bg-sheet px-5 font-medium shadow-float lg:hidden"
        onClick={() => sheet.current?.showModal()}><span>{t('open')}</span><span className="text-quiet">{t('skillsAnswer', { count: state.profile.skills.length })}</span></button>
      <dialog ref={sheet} aria-label={t('panel')} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        className="m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-y-auto rounded-t-[28px] bg-sheet p-5 pb-10 text-ink backdrop:bg-black/40 lg:hidden">
        {ready && <ProfilePanel state={state} closer={<button type="button" className="tap justify-center rounded-full bg-soft" aria-label={t('close')} onClick={() => sheet.current?.close()}><Icon name="close" /></button>} />}
      </dialog>
    </div>
  )
}
