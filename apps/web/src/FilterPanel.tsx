import { dayChoices, drawnFor, homeIn, jobStages, noFilters, places, writeFilters, type Filters, type Home } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { countryNames, setHome } from './country.ts'
import { useCountryOptions } from './CountrySelect.tsx'
import { parseRoute } from './routes.ts'

const popular = ['react', 'python', 'java', 'nodejs', 'go', 'aws', 'kubernetes', 'sql']
const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])
const placeLabel = { default: 'jobs.placeDefault', country: 'jobs.placeCountry', remote: 'jobs.placeRemote', anywhere: 'jobs.placeAnywhere' } as const

function Select({ label, value, onChange, options, active }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; active: boolean }) {
  const id = useId()
  return (
    <span className="relative inline-flex shrink-0">
      <label htmlFor={id} className="sr-only">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className={`min-h-11 max-w-60 cursor-pointer rounded-full border-r-[12px] border-transparent pl-4 text-[15px] ${active ? 'bg-ink text-invert' : 'bg-sheet'}`}>
        {options.map(([v, text]) => <option key={v} value={v} className="bg-sheet text-ink">{text}</option>)}
      </select>
    </span>
  )
}

export default function FilterPanel({ country, filters, change }: { country: Home | null; filters: Filters; change: (f: Filters) => void }) {
  const { t } = useTranslation()
  const { language } = parseRoute(useLocation().pathname)
  const every = useCountryOptions()
  const set = (part: Partial<Filters>) => change({ ...filters, ...part })
  return (
    <>
      <div role="group" aria-label={t('home.filters')} className="flex flex-wrap gap-2">
        <Select label={t('jobs.country')} value={country ?? drawnFor} active={false} onChange={(v) => setHome(homeIn(v) ?? 'other')} options={country ? every : countryNames(language, [drawnFor])} />
        <Select label={t('jobs.place')} value={filters.place} active={filters.place !== 'default'} onChange={(v) => set({ place: places.find((p) => p === v) ?? 'default' })}
          options={places.filter((p) => country !== 'other' || p !== 'country').map((p) => [p, t(placeLabel[p])])} />
        <Select label={t('jobs.stage')} value={filters.stages[0] ?? ''} active={filters.stages.length > 0} onChange={(v) => set({ stages: jobStages.filter((s) => s === v) })}
          options={[['', t('jobs.stage')], ...jobStages.map((s): [string, string] => [s, t(`jobs.${s}`)])]} />
        <Select label={t('jobs.date')} value={String(filters.days ?? '')} active={filters.days !== null} onChange={(v) => set({ days: dayChoices.find((d) => String(d) === v) ?? null })}
          options={[['', t('jobs.anyTime')], ...dayChoices.map((d): [string, string] => [String(d), t(`jobs.days_${d}`)])]} />
        <label className="chip"><input type="checkbox" className="sr-only" checked={filters.pay} onChange={() => set({ pay: !filters.pay })} />{t('jobs.pay')}</label>
      </div>
      <fieldset className="mt-3 min-w-0">
        <legend className="mb-2 text-sm text-quiet">{t('home.popular')}</legend>
        <div className="flex flex-wrap gap-2">
          {[...new Set([...popular, ...filters.skills])].map((s) => (
            <label key={s} className="chip"><input type="checkbox" className="sr-only" checked={filters.skills.includes(s)} onChange={() => set({ skills: toggle(filters.skills, s) })} />{skillName(s)}</label>
          ))}
        </div>
      </fieldset>
      {writeFilters(filters).size > 0 && <button type="button" className="link mt-2" onClick={() => change(noFilters)}>{t('home.reset')}</button>}
    </>
  )
}
