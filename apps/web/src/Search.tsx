import { dayChoices, drawnFor, homeIn, jobStages, noFilters, places, type Filters, type Home } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { countryNames, setHome } from './country.ts'
import { useCountryOptions } from './CountrySelect.tsx'
import { Icon } from './icons.tsx'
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
        className={`min-h-11 max-w-60 cursor-pointer rounded-full border-r-[12px] border-transparent pl-4 text-[15px] ${active ? 'bg-ink text-invert' : 'bg-soft'}`}>
        {options.map(([v, text]) => <option key={v} value={v} className="bg-sheet text-ink">{text}</option>)}
      </select>
    </span>
  )
}

export function Search({ country, filters, change, compact, ready }: { country: Home | null; ready: boolean; filters: Filters; change: (f: Filters) => void; compact: boolean }) {
  const { t } = useTranslation()
  const id = useId()
  const { language } = parseRoute(useLocation().pathname)
  const every = useCountryOptions()
  const set = (part: Partial<Filters>) => change({ ...filters, ...part })
  // The browser owns the text, so nothing React does can undo a letter. Text typed before the page
  // had started is picked up once it has. A change from elsewhere, such as Clear, replaces the text.
  const box = useRef<HTMLInputElement>(null)
  // What was typed here and not yet seen in the address. Null until the page has started.
  const sent = useRef<string[] | null>(null)
  useEffect(() => {
    if (!ready || !box.current) return
    const typedEarly = sent.current === null ? box.current.value : ''
    if (typedEarly && typedEarly !== filters.query) {
      sent.current = [typedEarly]
      change({ ...filters, query: typedEarly })
      return
    }
    const at = sent.current?.indexOf(filters.query) ?? -1
    if (at < 0) box.current.value = filters.query
    sent.current = at < 0 ? [filters.query] : (sent.current?.slice(at) ?? [])
  }, [ready, filters, change])
  // Beside an open job there is only room for the chosen skills. They must show, because they still filter.
  const chips = compact ? filters.skills : [...new Set([...popular, ...filters.skills])]
  const active = JSON.stringify(filters) !== JSON.stringify(noFilters)
  return (
    <search className={`mx-auto block w-full max-w-3xl ${compact ? '' : 'mt-6 sm:mt-8'}`}>
      <div className="rounded-[28px] border border-field bg-sheet p-2 shadow-float focus-within:border-ink">
        <div className="flex items-center gap-3 px-3">
          <Icon name="search" />
          <label htmlFor={id} className="sr-only">{t('home.search')}</label>
          <input ref={box} id={id} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" maxLength={80} defaultValue="" placeholder={t('home.placeholder')}
            onChange={(e) => { if (ready) { sent.current?.push(e.target.value); set({ query: e.target.value }) } }}
            className="h-14 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-quiet" />
          {filters.query && <button type="button" className="tap justify-center rounded-full hover:bg-soft" aria-label={t('home.clear')} onClick={() => set({ query: '' })}><Icon name="close" /></button>}
        </div>
        <div role="group" aria-label={t('home.filters')} className="scroller mt-1 sm:flex-wrap">
          <Select label={t('jobs.country')} value={country ?? drawnFor} active={false} onChange={(v) => setHome(homeIn(v) ?? 'other')} options={country ? every : countryNames(language, [drawnFor])} />
          <Select label={t('jobs.place')} value={filters.place} active={filters.place !== 'default'} onChange={(v) => set({ place: places.find((p) => p === v) ?? 'default' })}
            options={places.filter((p) => country !== 'other' || p !== 'country').map((p) => [p, t(placeLabel[p])])} />
          <Select label={t('jobs.stage')} value={filters.stages[0] ?? ''} active={filters.stages.length > 0} onChange={(v) => set({ stages: jobStages.filter((s) => s === v) })}
            options={[['', t('jobs.stage')], ...jobStages.map((s): [string, string] => [s, t(`jobs.${s}`)])]} />
          <Select label={t('jobs.date')} value={String(filters.days ?? '')} active={filters.days !== null} onChange={(v) => set({ days: dayChoices.find((d) => String(d) === v) ?? null })}
            options={[['', t('jobs.anyTime')], ...dayChoices.map((d): [string, string] => [String(d), t(`jobs.days_${d}`)])]} />
          <label className="chip border-transparent bg-soft"><input type="checkbox" className="sr-only" checked={filters.pay} onChange={() => set({ pay: !filters.pay })} />{t('jobs.pay')}</label>
          {active && <button type="button" className="link px-2" onClick={() => change(noFilters)}>{t('home.reset')}</button>}
        </div>
      </div>
      {chips.length > 0 && <fieldset className="mt-3 min-w-0 sm:mt-4">
        <legend className="sr-only">{t('home.popular')}</legend>
        <div className="scroller sm:flex-wrap sm:justify-center">
          {chips.map((s) => (
            <label key={s} className="chip"><input type="checkbox" className="sr-only" checked={filters.skills.includes(s)} onChange={() => set({ skills: toggle(filters.skills, s) })} />{skillName(s)}</label>
          ))}
        </div>
      </fieldset>}
    </search>
  )
}
