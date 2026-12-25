import type { Language } from '@prologue/core'
import { createInstance, type i18n } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { brand } from '../../../brand.config.ts'
import { loadFirstTexts, loadPageTexts } from './locales.ts'

const resources: Partial<Record<Language, Record<string, object>>> = {}
let shown: i18n | null = null
function add([language, texts]: [Language, Record<string, unknown>]): void {
  for (const [part, words] of Object.entries(texts)) {
    resources[language] = { ...resources[language], [part]: words as object }
    shown?.addResourceBundle(language, part, words)
  }
}
/** The texts of the first page, which must be there before anything is drawn. */
export const prepareTexts = async (language: Language): Promise<void> => add(await loadFirstTexts(language))
/** The texts of the other pages. */
export const preparePageTexts = async (language: Language): Promise<void> => add(await loadPageTexts(language))

export function createI18n(language: Language): i18n {
  shown = createInstance()
  void shown.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'en',
    initAsync: false,
    resources,
    interpolation: { escapeValue: false, defaultVariables: { brand: brand.name } },
  })
  return shown
}
