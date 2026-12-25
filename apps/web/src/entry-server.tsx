import type { FirstPage } from '@prologue/jobs/types'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { brand } from '../../../brand.config.ts'
import { App } from './App.tsx'
import { createI18n } from './i18n.ts'
import { LanguageFromPath } from './Root.tsx'
import { FirstPageContext } from './jobs-data.ts'
import practiceEn from './locales/practice.en.json'
import practiceHi from './locales/practice.hi.json'
import { parseRoute } from './routes.ts'

export { appPages, publicPages } from './routes.ts'
export const defaultSiteUrl = brand.pagesUrl

/** The title, and a description for the pages that search engines may list. */
export function about(page: string) {
  const { language, page: name } = parseRoute('/' + page)
  return { lang: language, title: createI18n(language).t(`${name}.title`), description: name === 'practice' ? (language === 'hi' ? practiceHi : practiceEn).description : null }
}

export function render(url: string, first: FirstPage | null) {
  const { language, page } = parseRoute('/' + url.slice(import.meta.env.BASE_URL.length))
  const { t } = createI18n(language)
  const html = renderToString(
    <StrictMode>
      <StaticRouter basename={import.meta.env.BASE_URL} location={url}>
        <FirstPageContext value={first}><LanguageFromPath><App /></LanguageFromPath></FirstPageContext>
      </StaticRouter>
    </StrictMode>,
  )
  return { html, title: t(`${page}.title`), description: t(`${page}.description`), lang: language }
}
