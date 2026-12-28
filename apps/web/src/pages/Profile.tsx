import { canMatch, citiesIn, personStages, targetRoles, type City } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { setHome, useHome } from '../country.ts'
import { useCountryOptions } from '../CountrySelect.tsx'
import { Icon } from '../icons.tsx'
import { edit, toggleCity, useCityName } from '../ProfilePanel.tsx'
import { send, useSetup } from '../profile.ts'
import { parseRoute, pathTo } from '../routes.ts'
import ResumeProblem from '../ResumeProblem.tsx'
import { SkillAdder } from '../SkillAdder.tsx'
import { suggestedSkills } from '../suggested-skills.ts'
import { UploadResume } from '../UploadResume.tsx'

/** With fewer skills than this, some common ones are offered. */
const PLENTY = 3
const SHOWN = 10

/** One line of the screen: what it is, and chips to tap. */
function Row({ label, id, children }: { label: string; id?: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-6 gap-y-2 border-t border-line py-5 sm:grid-cols-[9rem_1fr]">
      {id ? <label htmlFor={id} className="text-quiet sm:pt-2.5">{label}</label> : <h2 className="font-sans text-base tracking-normal text-quiet sm:pt-2.5">{label}</h2>}
      <div className="flex min-w-0 flex-wrap gap-2">{children}</div>
    </div>
  )
}
function ChipSelect({ id, value, options, choose, label, open = false }: { id?: string; label?: string; value: string; options: [string, string][]; choose: (v: string) => void; /** Nothing is chosen yet. */ open?: boolean }) {
  return (
    <select id={id} aria-label={label} value={value} onChange={(e) => choose(e.target.value)}
      className={`h-11 max-w-full cursor-pointer rounded-full border-r-[12px] border-transparent pl-4 ${open ? 'bg-soft' : 'bg-ink text-invert'}`}>
      {options.map(([v, name]) => <option key={v} value={v} className="bg-sheet text-ink">{name}</option>)}
    </select>
  )
}
function Removable({ name, remove }: { name: string; remove: () => void }) {
  const { t } = useTranslation('profile')
  return <button type="button" className="chip" aria-label={t('remove', { skill: name })} onClick={remove}>{name}<Icon name="close" /></button>
}

/** What the resume showed, on one screen, as chips to tap and fix. It is also where someone without a resume types it. */
export default function Profile() {
  const { t } = useTranslation('profile')
  const { value: { profile, cv, step, problem }, ready, saving } = useSetup()
  const { language } = parseRoute(useLocation().pathname)
  const navigate = useNavigate()
  const home = useHome()
  const countries = useCountryOptions()
  const cityName = useCityName()
  const id = useId()
  const [every, setEvery] = useState(false)
  const [asked, setAsked] = useState(false)
  if (!ready || !home) return null
  const { stage, role, skills, cities, remote } = profile
  const here = citiesIn(home)
  const picked = here.filter((c) => cities.includes(c))
  const missing = !stage ? 'needStage' : !skills.length ? 'needSkill' : null
  const add = (skill: string) => edit({ skills: [...skills, skill] })
  const shown = every ? skills : skills.slice(0, SHOWN)
  const offered = skills.length < PLENTY ? suggestedSkills[role ?? 'any'].filter((s) => !skills.includes(s)).slice(0, 8) : []
  const show = () => {
    if (missing) { setAsked(true); return }
    void send({ type: 'typeInstead' }).then(() => navigate(pathTo(language, 'home')))
  }
  return (
    <div className="mx-auto max-w-2xl px-4">
      <h1>{t(cv ? 'heading' : 'headingEmpty')}</h1>
      <p className="mt-3 mb-7 text-lg break-words text-quiet">{cv ? t(Object.keys(cv.from).length ? 'intro' : 'foundNone', { name: cv.name }) : t('introEmpty')}</p>
      {saving === 'failed' && <p role="alert" className="mb-6 rounded-2xl bg-dawn px-4 py-3 text-on-dawn">{t('failed')}</p>}
      <div role="alert" className="empty:hidden">{step === 'problem' && problem && <p className="mb-6 rounded-[22px] bg-dawn px-5 py-4 text-on-dawn">{problem === 'load' ? t('translation:home.notRead') : <ResumeProblem />}</p>}</div>
      <Row label={t('labels.stage')} id={`${id}stage`}>
        <ChipSelect id={`${id}stage`} value={stage ?? ''} open={!stage} choose={(v) => edit({ stage: personStages.find((s) => s === v) ?? null })}
          options={[...(stage ? [] : [['', t('choose')] satisfies [string, string]]), ...personStages.map((s): [string, string] => [s, t(`stages.${s}`)])]} />
      </Row>
      <Row label={t('labels.role')} id={`${id}role`}>
        <ChipSelect id={`${id}role`} value={role ?? ''} open={!role} choose={(v) => edit({ role: targetRoles.find((r) => r === v) ?? null })}
          options={[['', t('anyRole')], ...targetRoles.map((r): [string, string] => [r, t(`roles.${r}`)])]} />
      </Row>
      <Row label={t('labels.skills')}>
        {shown.map((s) => <Removable key={s} name={skillName(s)} remove={() => edit({ skills: skills.filter((x) => x !== s) })} />)}
        {skills.length > shown.length && <button type="button" className="link px-2" onClick={() => setEvery(true)}>{t('moreSkills', { count: skills.length - shown.length })}</button>}
        {offered.map((s) => <button key={s} type="button" className="chip border-dashed border-field" onClick={() => add(s)}>+ {skillName(s)}</button>)}
        <div className="mt-1 w-full max-w-sm"><SkillAdder chosen={skills} add={add} /></div>
      </Row>
      <Row label={t('labels.places')}>
        <ChipSelect label={t('translation:jobs.country')} value={home} options={countries} choose={(v) => setHome(countries.find(([c]) => c === v)?.[0] as typeof home)} />
        {picked.map((c) => <Removable key={c} name={cityName(c)} remove={() => edit({ cities: cities.filter((x) => x !== c) })} />)}
        {here.length > picked.length && <ChipSelect label={t('addCity')} open value="" choose={(v) => edit({ cities: toggleCity(cities, v as City) })}
          options={[['', t(picked.length ? 'addCity' : 'anyCity')], ...here.filter((c) => !picked.includes(c)).map((c): [string, string] => [c, cityName(c)])]} />}
        <label className="chip"><input type="checkbox" className="sr-only" checked={remote} onChange={() => edit({ remote: !remote })} />{t('cities.remote')}</label>
      </Row>
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <button type="button" className="button-main min-h-13 px-9 text-lg" onClick={show}>{t('show')}</button>
        <UploadResume className="button min-h-13">{t(cv ? 'another' : 'translation:home.upload')}</UploadResume>
      </div>
      <p role="alert" className="mt-3">{asked && missing && !canMatch(profile) ? t(missing) : ''}</p>
      <p className="mt-2 flex items-center gap-2 text-quiet"><Icon name="privacy" />{t('translation:home.private')}</p>
    </div>
  )
}
