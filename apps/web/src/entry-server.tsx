import { languages } from '@prologue/core'
import type { FirstPage } from '@prologue/jobs/types'
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { brand } from '../../../brand.config.ts'
import { App } from './App.tsx'
import { createI18n, preparePageTexts, prepareTexts } from './i18n.ts'
import { LanguageFromPath } from './Root.tsx'
import { FirstPageContext } from './jobs-data.ts'
import { parseRoute } from './routes.ts'

export { languages }
export { appPages, publicPages } from './routes.ts'
/** Every text, for drawing pages in all languages. */
export const loadTexts = () => Promise.all(languages.flatMap((l) => [prepareTexts(l), preparePageTexts(l)]))
export const defaultSiteUrl = brand.pagesUrl

/** The title, and a description for the pages that search engines may list. */
export function about(page: string) {
  const { language, page: name } = parseRoute('/' + page)
  const { t } = createI18n(language)
  return { lang: language, title: t(`${name}.title`), description: name === 'practice' ? t('practice:description') : null }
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
