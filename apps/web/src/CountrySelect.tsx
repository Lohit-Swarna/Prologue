import { countries, homeIn, type Home } from '@prologue/core'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { countryNames } from './country.ts'
import { parseRoute } from './routes.ts'

/** Every country by name, then "Another country". */
export function useCountryOptions(): [string, string][] {
  const { t } = useTranslation()
  const { language } = parseRoute(useLocation().pathname)
  const other = t('jobs.otherCountry')
  return useMemo(() => [...countryNames(language, countries), ['other', other]], [language, other])
}

/** For the profile and the email form, where a label is shown above. */
export function CountryField({ id, value, choose }: { id: string; value: Home; choose: (home: Home) => void }) {
  const { t } = useTranslation()
  const options = useCountryOptions()
  return (
    <div className="mb-3 max-w-sm">
      <label htmlFor={id} className="text-sm text-quiet">{t('jobs.country')}</label>
      <select id={id} value={value} onChange={(e) => choose(homeIn(e.target.value) ?? 'other')} className="mt-1 h-12 w-full cursor-pointer rounded-full border-r-[14px] border-transparent bg-soft pl-5">
        {options.map(([v, name]) => <option key={v} value={v} className="bg-sheet text-ink">{name}</option>)}
      </select>
    </div>
  )
}
