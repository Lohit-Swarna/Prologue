import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { brand } from '../../../brand.config.ts'
import { App } from './App.tsx'
import { createI18n } from './i18n.ts'
import { LanguageFromPath } from './Root.tsx'
import { parseRoute } from './routes.ts'

export { publicPages } from './routes.ts'
export const defaultSiteUrl = brand.pagesUrl

export function render(url: string) {
  const { language, page } = parseRoute('/' + url.slice(import.meta.env.BASE_URL.length))
  const { t } = createI18n(language)
  const html = renderToString(
    <StrictMode>
      <StaticRouter basename={import.meta.env.BASE_URL} location={url}>
        <LanguageFromPath><App /></LanguageFromPath>
      </StaticRouter>
    </StrictMode>,
  )
  return { html, title: t(`${page}.title`), description: t(`${page}.description`), lang: language }
}
