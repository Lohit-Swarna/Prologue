import type { Language } from '@prologue/core'

type Texts = Record<string, unknown>
// Every language is two files of its own: what the first page needs, and the rest.
const first: Record<Language, () => Promise<{ default: Texts }>> = {
  en: () => import('./locales/en.json'),
  hi: () => import('./locales/hi.json'),
  es: () => import('./locales/es.json'),
  pt: () => import('./locales/pt.json'),
  fr: () => import('./locales/fr.json'),
  de: () => import('./locales/de.json'),
  ja: () => import('./locales/ja.json'),
}
const others: Record<Language, () => Promise<{ default: Texts }>> = {
  en: () => import('./locales/en.pages.json'),
  hi: () => import('./locales/hi.pages.json'),
  es: () => import('./locales/es.pages.json'),
  pt: () => import('./locales/pt.pages.json'),
  fr: () => import('./locales/fr.pages.json'),
  de: () => import('./locales/de.pages.json'),
  ja: () => import('./locales/ja.pages.json'),
}
/** If a language cannot be had, the page is in English. */
const load = async (files: typeof first, language: Language): Promise<[Language, Texts]> => {
  try { return [language, (await files[language]()).default] } catch { return ['en', (await files.en()).default] }
}
export const loadFirstTexts = async (language: Language): Promise<[Language, Texts]> => {
  const [got, translation] = await load(first, language)
  return [got, { translation }]
}
export const loadPageTexts = (language: Language): Promise<[Language, Texts]> => load(others, language)
