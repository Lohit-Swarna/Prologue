import { useMemo, type ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'
import { useLocation } from 'react-router'
import { createI18n } from './i18n.ts'
import { parseRoute } from './routes.ts'

/** The language comes from the path, so each language has its own shareable, prerendered address. */
export function LanguageFromPath({ children }: { children: ReactNode }) {
  const { language } = parseRoute(useLocation().pathname)
  const i18n = useMemo(() => createI18n(language), [language])
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}
