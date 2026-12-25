import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import en from '../locales/settings.en.json'
import hi from '../locales/settings.hi.json'
import { languages } from '../locales.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { downloadData, loadData } from '../backup.ts'
import { forgetAll } from '../stored.ts'
import { currentTheme, setTheme, themes, type Theme } from '../theme.ts'

const languageNames = { en: 'English', hi: 'हिन्दी' }

export default function Settings() {
  const { t, i18n } = useTranslation('settings')
  const navigate = useNavigate()
  const { language } = parseRoute(useLocation().pathname)
  if (!i18n.hasResourceBundle(language, 'settings')) i18n.addResourceBundle(language, 'settings', language === 'hi' ? hi : en)
  const [theme, choose] = useState<Theme>(currentTheme)
  const [saved, setSaved] = useState(true)
  const [step, setStep] = useState<'idle' | 'asking' | 'done' | 'failed' | 'loaded' | 'notLoaded'>('idle')
  return (
    <div className="mx-auto max-w-2xl">
      <h1>{t('heading')}</h1>
      <fieldset className="mt-8 rounded-[28px] border border-line p-6">
        <legend className="float-left mb-2 w-full font-display text-2xl">{t('theme')}</legend>
        {themes.map((name) => (
          <label key={name} className="clear-both flex min-h-11 items-center gap-3">
            <input type="radio" name="theme" className="size-5 accent-ink" checked={theme === name}
              onChange={() => { choose(name); setSaved(setTheme(name)) }} />
            {t(name)}
          </label>
        ))}
        <p role="status">{saved ? '' : t('notSaved')}</p>
      </fieldset>
      <fieldset className="mt-8 rounded-[28px] border border-line p-6">
        <legend className="float-left mb-2 w-full font-display text-2xl">{t('language')}</legend>
        {languages.map((code) => (
          <label key={code} lang={code} className="clear-both flex min-h-11 items-center gap-3">
            <input type="radio" name="language" className="size-5 accent-ink" checked={language === code}
              onChange={() => void navigate(pathTo(code, 'settings'))} />
            {languageNames[code]}
          </label>
        ))}
      </fieldset>
      <section className="mt-8 rounded-[28px] border border-line p-6">
        <h2>{t('data')}</h2>
        <p className="mt-1 text-quiet">{t('dataBody')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="button" onClick={() => void downloadData()}>{t('download')}</button>
          <label className="button relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">{t('load')}
            <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void loadData(file).then((found) => { if (found) choose(found); setStep(found ? 'loaded' : 'notLoaded') })
            }} />
          </label>
        </div>
        <p className="mt-2 text-sm text-quiet">{t('loadNote')}</p>
        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-6">
          {step === 'asking' ? <>
            <button type="button" className="button-main" onClick={() => void forgetAll().then(() => { setTheme('system'); choose('system'); setStep('done') }, () => setStep('failed'))}>{t('confirm')}</button>
            <button type="button" className="button" onClick={() => setStep('idle')}>{t('cancel')}</button>
          </> : <button type="button" className="button" onClick={() => setStep('asking')}>{t('delete')}</button>}
        </div>
        <p role="status" className="mt-2">{step === 'done' ? t('deleted') : step === 'failed' ? t('deleteFailed') : step === 'loaded' ? t('loaded') : step === 'notLoaded' ? t('notLoaded') : ''}</p>
      </section>
      <p className="mt-6"><Link to={pathTo(language, 'privacy')} className="link">{t('translation:nav.privacy')}</Link></p>
    </div>
  )
}
