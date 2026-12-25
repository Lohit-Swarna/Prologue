import { citiesIn, personStages, targetRoles, type City, type Home, type Profile, type Setup } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { cityName } from './city-names.ts'
import { setHome, useHome } from './country.ts'
import { CountryField } from './CountrySelect.tsx'
import { Icon } from './icons.tsx'
import { send } from './profile.ts'
import { parseRoute } from './routes.ts'
import { SkillAdder } from './SkillAdder.tsx'

export const edit = (change: Partial<Profile>) => send({ type: 'edit', change })
/** "Anywhere" replaces single cities, and a single city replaces it. */
export function toggleCity(chosen: City[], city: City): City[] {
  if (chosen.includes(city)) return chosen.filter((c) => c !== city)
  return city === 'anywhere' ? ['anywhere'] : [...chosen.filter((c) => c !== 'anywhere'), city]
}

/** The name of a city or of "Anywhere", in the page's language. */
export function useCityName(): (city: City) => string {
  const { t } = useTranslation('profile')
  const { language } = parseRoute(useLocation().pathname)
  return (city) => (city === 'anywhere' ? t('cities.anywhere') : cityName(city, language))
}

/** A country, its cities, and remote work. */
export function PlaceFields({ home, setHome, cities, remote, change }: { home: Home; setHome: (home: Home) => void; cities: City[]; remote: boolean; change: (part: { cities?: City[]; remote?: boolean }) => void }) {
  const { t } = useTranslation('profile')
  const id = useId()
  const name = useCityName()
  return (
    <>
      <CountryField id={id} value={home} choose={setHome} />
      <div className="flex flex-wrap gap-2">
        {citiesIn(home).map((c) => <label key={c} className="chip"><input type="checkbox" className="sr-only" checked={cities.includes(c)} onChange={() => change({ cities: toggleCity(cities, c) })} />{name(c)}</label>)}
        <label className="chip"><input type="checkbox" className="sr-only" checked={remote} onChange={() => change({ remote: !remote })} />{t('cities.remote')}</label>
      </div>
    </>
  )
}
export function ProfilePlaces({ profile }: { profile: Profile }) {
  const home = useHome()
  return home && <PlaceFields home={home} setHome={setHome} cities={profile.cities} remote={profile.remote} change={(part) => edit(part)} />
}

export function Pick({ label, value, none, options, choose }: { label: string; value: string; none: string; options: [string, string][]; choose: (v: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="text-sm text-quiet">{label}</label>
      <select id={id} value={value} onChange={(e) => choose(e.target.value)} className="mt-1 h-12 w-full cursor-pointer rounded-full border-r-[14px] border-transparent bg-soft pl-5">
        <option value="" className="bg-sheet text-ink">{none}</option>
        {options.map(([v, name]) => <option key={v} value={v} className="bg-sheet text-ink">{name}</option>)}
      </select>
    </div>
  )
}

export function ProfilePanel({ state, closer }: { state: Setup; closer?: ReactNode }) {
  const { t } = useTranslation('profile')
  const { profile, cv } = state
  const remove = (id: string) => edit({ skills: profile.skills.filter((s) => s !== id) })
  return (
    <div className="grid gap-5">
      <div className="flex min-h-11 items-center justify-between"><h2>{t('panel')}</h2>{closer}</div>
      <Pick label={t('labels.stage')} value={profile.stage ?? ''} none={t('empty')} options={personStages.map((s) => [s, t(`stages.${s}`)])} choose={(v) => edit({ stage: personStages.find((s) => s === v) ?? null })} />
      <Pick label={t('labels.role')} value={profile.role ?? ''} none={t('notSure')} options={targetRoles.map((r) => [r, t(`roles.${r}`)])} choose={(v) => edit({ role: targetRoles.find((r) => r === v) ?? null })} />
      <section>
        <h3 className="text-sm text-quiet">{t('labels.skills')}</h3>
        {!profile.skills.length && <p className="mt-1">{t('empty')}</p>}
        <ul className="mt-2 flex flex-wrap gap-2">
          {profile.skills.map((s) => (
            <li key={s} className="flex min-h-11 items-center rounded-full bg-soft pl-4">
              <span>{skillName(s)}{cv?.from[s]?.[0] && <span className="block text-sm/4 text-quiet">{t(`from.${cv.from[s][0]}`)}</span>}</span>
              <button type="button" className="tap justify-center rounded-full text-quiet hover:text-ink" aria-label={t('remove', { skill: skillName(s) })} onClick={() => remove(s)}><Icon name="close" /></button>
            </li>
          ))}
        </ul>
        <div className="mt-3"><SkillAdder chosen={profile.skills} add={(id) => edit({ skills: [...profile.skills, id] })} /></div>
      </section>
      <section><h3 className="mb-2 text-sm text-quiet">{t('labels.places')}</h3><ProfilePlaces profile={profile} /></section>
    </div>
  )
}
