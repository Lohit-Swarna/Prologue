import { cities, personStages } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { Icon } from './icons.tsx'
import { cardStore, newsletter, whyRefused, type Choices, type EmailRefusal } from './newsletter.ts'
import { useSetup } from './profile.ts'
import { Pick, toggleCity } from './ProfilePanel.tsx'
import { parseRoute, pathTo } from './routes.ts'
import { SkillAdder } from './SkillAdder.tsx'

const MOST_SKILLS = 20

/** Which jobs to send, and how often. */
export function ChoiceFields({ value, change }: { value: Choices; change: (part: Partial<Choices>) => void }) {
  const { t } = useTranslation('emails')
  const name = useId()
  return (
    <div className="grid gap-5">
      <section aria-labelledby={`${name}-skills`}>
        <p id={`${name}-skills`} className="text-sm text-quiet">{t('profile:labels.skills')}</p>
        <ul className="mt-2 flex flex-wrap gap-2 empty:hidden">
          {value.skills.map((s) => (
            <li key={s} className="flex min-h-11 items-center rounded-full border border-line bg-sheet pl-4">{skillName(s)}
              <button type="button" className="tap justify-center rounded-full text-quiet hover:text-ink" aria-label={t('profile:remove', { skill: skillName(s) })} onClick={() => change({ skills: value.skills.filter((x) => x !== s) })}><Icon name="close" /></button>
            </li>
          ))}
        </ul>
        {value.skills.length < MOST_SKILLS && <div className="mt-3 max-w-sm"><SkillAdder chosen={value.skills} add={(id) => change({ skills: [...value.skills, id] })} /></div>}
      </section>
      <div className="max-w-sm"><Pick label={t('profile:labels.stage')} value={value.stage ?? ''} none={t('profile:empty')} options={personStages.map((s) => [s, t(`profile:stages.${s}`)])} choose={(v) => change({ stage: personStages.find((s) => s === v) ?? null })} /></div>
      <fieldset>
        <legend className="mb-2 text-sm text-quiet">{t('profile:labels.places')}</legend>
        <div className="flex flex-wrap gap-2">
          {cities.map((c) => <label key={c} className="chip"><input type="checkbox" className="sr-only" checked={value.cities.includes(c)} onChange={() => change({ cities: toggleCity(value.cities, c) })} />{t(`profile:cities.${c}`)}</label>)}
          <label className="chip"><input type="checkbox" className="sr-only" checked={value.remote} onChange={() => change({ remote: !value.remote })} />{t('profile:cities.remote')}</label>
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm text-quiet">{t('often')}</legend>
        <div className="flex flex-wrap gap-2">
          {(['week', 'day'] as const).map((e) => <label key={e} className="chip"><input type="radio" name={name} className="sr-only" checked={value.every === e} onChange={() => change({ every: e })} />{t(`every.${e}`)}</label>)}
        </div>
      </fieldset>
    </div>
  )
}

/** Asks for an address and sends the question that has to be answered from the inbox. */
export function AskForm({ main, refuse, done }: { main?: boolean; refuse?: () => void; done?: () => void }) {
  const { t } = useTranslation('emails')
  const { language } = parseRoute(useLocation().pathname)
  const { profile } = useSetup().value
  // Choices follow the profile until someone changes them here. The profile itself is not changed.
  const [own, setOwn] = useState<Partial<Choices>>({})
  const choices: Choices = { skills: profile.skills.slice(0, MOST_SKILLS), stage: profile.stage, cities: profile.cities, remote: profile.remote, every: 'week', ...own }
  const [open, setOpen] = useState(main ?? false)
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'needSkill' | 'needEmail' | EmailRefusal>('idle')
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const sent = useRef<HTMLHeadingElement>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => { if (state === 'sent') sent.current?.focus() }, [state])
  const Heading = main ? 'h1' : 'h2'
  const names = new Intl.ListFormat(language).format(choices.skills.slice(0, 2).map(skillName))

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (state === 'sending') return
    if (!field.current?.checkValidity() || !email.trim()) { setState('needEmail'); field.current?.focus(); return }
    if (!choices.skills.length) { setState('needSkill'); setOpen(true); return }
    setState('sending')
    const { signal } = (request.current = new AbortController())
    try {
      await newsletter.ask(email.trim(), language, choices, signal)
      setState('sent')
      done?.()
      await cardStore.update((m) => ({ ...m, asked: true }))
    } catch (error) { if (!signal.aborted) setState(whyRefused(error)) }
  }
  if (state === 'sent') return (
    <div><Heading ref={sent} tabIndex={-1} className="outline-none">{t('check')}</Heading><p className="mt-2 break-words">{t('checkBody', { email: email.trim() })}</p></div>
  )
  const problem = state === 'idle' || state === 'sending' ? '' : state === 'needSkill' || state === 'needEmail' ? t(state) : t(`refused.${state}`)
  return (
    <form noValidate onSubmit={(e) => void submit(e)}>
      <Heading>{t(`${choices.every}${names ? '' : 'Any'}`, { skills: names })}</Heading>
      <label htmlFor={id} className="mt-4 block text-sm text-quiet">{t('address')}</label>
      <div className="mt-1 flex flex-wrap gap-2">
        <input ref={field} id={id} type="email" required autoComplete="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)}
          aria-invalid={state === 'needEmail'} aria-describedby={`${id}-problem ${id}-agree`} className="h-12 min-w-0 flex-1 basis-56 rounded-full border border-field bg-sheet px-5 text-ink" />
        <button type="submit" className="button-main" aria-disabled={state === 'sending'}>{t(state === 'sending' ? 'sending' : 'send')}</button>
        {refuse && <button type="button" className="button" onClick={refuse}>{t('notNow')}</button>}
      </div>
      <p id={`${id}-problem`} role="alert" className="mt-2 font-medium empty:hidden">{problem}</p>
      {main ? <div className="mt-6"><ChoiceFields value={choices} change={(part) => setOwn({ ...own, ...part })} /></div> : (
        <details className="mt-2" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary className="link">{t('choices')}</summary>
          <div className="pt-2 pb-3"><ChoiceFields value={choices} change={(part) => setOwn({ ...own, ...part })} /></div>
        </details>
      )}
      <p id={`${id}-agree`} className="mt-3 text-sm text-quiet">{t(`agree.${choices.every}`)} <Link to={pathTo(language, 'privacy')} className="underline underline-offset-2">{t('translation:nav.privacy')}</Link></p>
    </form>
  )
}
