import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { languages } from '../locales.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { currentTheme, setTheme, themes, type Theme } from '../theme.ts'

const languageNames = { en: 'English', hi: 'हिन्दी' }

export function Settings() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { language } = parseRoute(useLocation().pathname)
  const [theme, choose] = useState<Theme>(currentTheme)
  const [saved, setSaved] = useState(true)
  return (
    <>
      <h1>{t('settings.heading')}</h1>
      <fieldset className="mt-8">
        <legend className="text-lg font-semibold">{t('settings.theme')}</legend>
        {themes.map((name) => (
          <label key={name} className="flex min-h-11 items-center gap-3">
            <input type="radio" name="theme" className="size-5 accent-spruce" checked={theme === name}
              onChange={() => { choose(name); setSaved(setTheme(name)) }} />
            {t(`settings.${name}`)}
          </label>
        ))}
        <p role="status">{saved ? '' : t('settings.notSaved')}</p>
      </fieldset>
      <fieldset className="mt-8">
        <legend className="text-lg font-semibold">{t('settings.language')}</legend>
        {languages.map((code) => (
          <label key={code} lang={code} className="flex min-h-11 items-center gap-3">
            <input type="radio" name="language" className="size-5 accent-spruce" checked={language === code}
              onChange={() => void navigate(pathTo(code, 'settings'))} />
            {languageNames[code]}
          </label>
        ))}
      </fieldset>
    </>
  )
}
