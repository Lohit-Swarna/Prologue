import { createInstance, type i18n } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { brand } from '../../../brand.config.ts'
import en from './locales/en.json'
import hi from './locales/hi.json'
import type { Language } from './locales.ts'

export function createI18n(language: Language): i18n {
  const instance = createInstance()
  void instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'en',
    initAsync: false,
    resources: { en: { translation: en }, hi: { translation: hi } },
    interpolation: { escapeValue: false, defaultVariables: { brand: brand.name } },
  })
  return instance
}
