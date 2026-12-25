import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { brand } from '../../../brand.config.ts'
import { Home } from './pages/Home.tsx'
import { Missing } from './pages/Missing.tsx'
import { Privacy } from './pages/Privacy.tsx'
import { Settings } from './pages/Settings.tsx'
import { parseRoute, pathTo } from './routes.ts'

const pages = { home: Home, privacy: Privacy, settings: Settings, missing: Missing }

export function App() {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const { language, page } = parseRoute(pathname)
  const main = useRef<HTMLElement>(null)
  const shown = useRef(pathname)
  const Page = pages[page]

  useEffect(() => {
    document.title = t(`${page}.title`)
    document.documentElement.lang = language
    // Move focus on navigation, so screen readers start at the new page. Not on first load.
    if (shown.current !== pathname) {
      shown.current = pathname
      window.scrollTo(0, 0)
      main.current?.focus()
    }
  }, [t, i18n.language, language, page, pathname])

  return (
    <div className="mx-auto flex min-h-dvh max-w-[67.5rem] flex-col px-4 sm:px-6">
      <a href="#main" className="sr-only focus:not-sr-only focus:tap">{t('skip')}</a>
      <header className="flex flex-wrap items-center justify-between gap-x-6 border-b border-line py-2">
        {__DEPLOY_ENV__ === 'staging' && (
        <p className="order-first basis-full rounded-md border-2 border-marigold px-3 py-1 font-semibold">{t('staging')}</p>
      )}
        <Link to={pathTo(language, 'home')} className="tap gap-2 text-lg font-semibold">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="32" height="32" />
          {brand.name}
        </Link>
        <nav aria-label={t('nav.label')} className="flex flex-wrap gap-x-5">
          {(['privacy', 'settings'] as const).map((name) => (
            <Link key={name} to={pathTo(language, name)} className="link" aria-current={page === name ? 'page' : undefined}>
              {t(`nav.${name}`)}
            </Link>
          ))}
        </nav>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="flex-1 py-10 outline-none">
        <Page />
      </main>
    </div>
  )
}
