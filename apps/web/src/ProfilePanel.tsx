import { citiesIn, type City, type Home, type Profile } from '@prologue/core'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { cityName } from './city-names.ts'
import { CountryField } from './CountrySelect.tsx'
import { send } from './profile.ts'
import { parseRoute } from './routes.ts'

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
