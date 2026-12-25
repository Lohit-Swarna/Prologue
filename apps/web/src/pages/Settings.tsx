import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { languages } from '../locales.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { forgetAll } from '../tracker.ts'
import { currentTheme, setTheme, themes, type Theme } from '../theme.ts'

const languageNames = { en: 'English', hi: 'हिन्दी' }

export function Settings() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { language } = parseRoute(useLocation().pathname)
  const [theme, choose] = useState<Theme>(currentTheme)
  const [saved, setSaved] = useState(true)
  const [step, setStep] = useState<'idle' | 'asking' | 'done' | 'failed'>('idle')
  return (
    <div className="mx-auto max-w-2xl">
      <h1>{t('settings.heading')}</h1>
      <fieldset className="mt-8 rounded-[28px] border border-line p-6">
        <legend className="float-left mb-2 w-full font-display text-2xl">{t('settings.theme')}</legend>
        {themes.map((name) => (
          <label key={name} className="clear-both flex min-h-11 items-center gap-3">
            <input type="radio" name="theme" className="size-5 accent-ink" checked={theme === name}
              onChange={() => { choose(name); setSaved(setTheme(name)) }} />
            {t(`settings.${name}`)}
          </label>
        ))}
        <p role="status">{saved ? '' : t('settings.notSaved')}</p>
      </fieldset>
      <fieldset className="mt-8 rounded-[28px] border border-line p-6">
        <legend className="float-left mb-2 w-full font-display text-2xl">{t('settings.language')}</legend>
        {languages.map((code) => (
          <label key={code} lang={code} className="clear-both flex min-h-11 items-center gap-3">
            <input type="radio" name="language" className="size-5 accent-ink" checked={language === code}
              onChange={() => void navigate(pathTo(code, 'settings'))} />
            {languageNames[code]}
          </label>
        ))}
      </fieldset>
      <section className="mt-8 rounded-[28px] border border-line p-6">
        <h2>{t('settings.data')}</h2>
        <p className="mt-1 text-quiet">{t('settings.dataBody')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {step === 'asking' ? <>
            <button type="button" className="button-main" onClick={() => void forgetAll().then(() => { setTheme('system'); choose('system'); setStep('done') }, () => setStep('failed'))}>{t('settings.confirm')}</button>
            <button type="button" className="button" onClick={() => setStep('idle')}>{t('settings.cancel')}</button>
          </> : <button type="button" className="button" onClick={() => setStep('asking')}>{t('settings.delete')}</button>}
        </div>
        <p role="status" className="mt-2">{step === 'done' ? t('settings.deleted') : step === 'failed' ? t('settings.deleteFailed') : ''}</p>
      </section>
    </div>
  )
}
