import { languageIn, languageNames } from '@prologue/core'
import { Suspense, useEffect, useRef, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { brand } from '../../../brand.config.ts'
import { Icon, Mascot } from './icons.tsx'
import { withTexts } from './with-texts.ts'
import { LoadGuard } from './LoadGuard.tsx'
import { Home } from './pages/Home.tsx'
import { Missing } from './pages/Missing.tsx'
import { Privacy } from './pages/Privacy.tsx'
import { parseRoute, pathTo } from './routes.ts'

// Loaded when opened, to keep the first page small.
const Profile = withTexts(() => import('./pages/Profile.tsx'))
const Practice = withTexts(() => import('./pages/Practice.tsx'))
const Saved = withTexts(() => import('./pages/Saved.tsx'))
const Settings = withTexts(() => import('./pages/Settings.tsx'))
const Assistant = withTexts(() => import('./pages/Assistant.tsx'))
const Connections = withTexts(() => import('./pages/Connections.tsx'))
const Email = __NEWSLETTER_URL__ ? withTexts(() => import('./pages/Email.tsx')) : Missing
const pages = { assistant: Assistant, connections: Connections, email: Email, home: Home, job: Home, profile: Profile, practice: Practice, saved: Saved, privacy: Privacy, settings: Settings, missing: Missing }
const links = [['home', 'jobs'], ['profile', 'profile'], ['assistant', 'assistant'], ['practice', 'practice'], ['saved', 'saved'], ['connections', 'connections'], ['settings', 'settings']] as const

/** On small screens these are at the top, because the bar below has room for five. */
const onTop: readonly string[] = ['connections', 'settings']

const never = () => () => undefined
/** The first language the browser asks for that we have. Null while the page is still the prerendered one. */
const wanted = () => navigator.languages.map((l) => languageIn(l.slice(0, 2))).find(Boolean) ?? null

export function App() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { language, page, jobId } = parseRoute(pathname)
  const theirs = useSyncExternalStore(never, wanted, () => null)
  const main = useRef<HTMLElement>(null)
  const shown = useRef(page)
  const Page = pages[page]

  useEffect(() => {
    document.title = t(`${page}.title`)
    document.documentElement.lang = language
    const before = shown.current
    shown.current = page
    // Opening or closing a job keeps the list where it was. Job details take focus themselves.
    if (before === page || (before === 'job' && page === 'home')) return
    window.scrollTo(0, 0)
    if (page !== 'job') main.current?.focus()
  }, [t, language, page, jobId])

  return (
    <div className="mx-auto max-w-[96rem] lg:grid lg:grid-cols-[15rem_1fr] lg:gap-3 lg:p-3">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-30 focus:button-main">{t('skip')}</a>
      <header className="flex flex-col lg:sticky lg:top-3 lg:h-[calc(100dvh-1.5rem)] lg:rounded-[28px] lg:bg-sheet lg:p-3 lg:shadow-float">
        <div className="flex flex-wrap items-center justify-between gap-x-2 px-4 py-2 lg:block lg:px-2">
          <Link to={pathTo(language, 'home')} className="tap mr-auto gap-2.5 font-display text-[1.6rem] tracking-[-0.03em]"><Mascot size={34} />{brand.name}</Link>
          {__DEPLOY_ENV__ === 'staging' && <p className="rounded-full bg-dawn px-3 py-1 text-sm text-on-dawn max-lg:order-1 lg:mt-2 lg:inline-block">{t('staging')}</p>}
          {theirs && theirs !== language && language === 'en' && page !== 'settings' && <a href={import.meta.env.BASE_URL + pathTo(theirs, page === 'job' || page === 'missing' ? 'home' : page).slice(1)} lang={theirs} className="link max-lg:order-1 lg:mt-2">{languageNames[theirs].own}</a>}
          <p className="flex lg:hidden">{(['connections', 'settings'] as const).map((name) => <Link key={name} to={pathTo(language, name)} aria-label={t(`nav.${name}`)} aria-current={page === name ? 'page' : undefined} className="tap justify-center rounded-full aria-[current]:bg-sheet"><Icon name={name} /></Link>)}</p>
        </div>
        <nav aria-label={t('nav.label')} className="max-lg:fixed max-lg:inset-x-3 max-lg:bottom-3 max-lg:z-20 max-lg:rounded-[24px] max-lg:border max-lg:border-line max-lg:bg-sheet max-lg:p-1.5 max-lg:shadow-float lg:mt-4">
          <ul className="flex lg:flex-col lg:gap-1">
            {links.map(([name, icon]) => {
              const current = page === name || (page === 'job' && name === 'home')
              return (
                <li key={name} className={`min-w-0 flex-1 ${onTop.includes(name) ? 'max-lg:hidden' : ''}`}>
                  <Link to={pathTo(language, name)} aria-current={current ? 'page' : undefined}
                    className="flex min-h-12 items-center rounded-[18px] text-quiet transition-colors duration-150 hover:text-ink aria-[current]:bg-soft aria-[current]:font-medium aria-[current]:text-ink max-lg:flex-col max-lg:justify-center max-lg:text-sm lg:gap-3 lg:px-4">
                    <Icon name={icon} filled={false} /><span className="max-w-full truncate">{t(`nav.${name}`)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <Link to={pathTo(language, 'privacy')} aria-current={page === 'privacy' ? 'page' : undefined} className="mt-auto flex min-h-12 items-center gap-3 rounded-[18px] px-4 text-quiet hover:text-ink aria-[current]:bg-soft aria-[current]:font-medium aria-[current]:text-ink max-lg:hidden"><Icon name="privacy" />{t('nav.privacy')}</Link>
        {__NEWSLETTER_URL__ && <Link to={pathTo(language, 'email')} aria-current={page === 'email' ? 'page' : undefined} className="flex min-h-12 items-center gap-3 rounded-[18px] px-4 text-quiet hover:text-ink aria-[current]:bg-soft aria-[current]:font-medium aria-[current]:text-ink max-lg:hidden"><Icon name="mail" />{t('nav.email')}</Link>}
        <a href={brand.repoUrl} className="flex min-h-12 items-center gap-3 rounded-[18px] px-4 text-quiet hover:text-ink max-lg:hidden"><Icon name="code" />{t('nav.source')}</a>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="min-h-dvh rounded-t-[28px] bg-sheet px-2 pt-8 pb-32 outline-none sm:px-6 lg:min-h-[calc(100dvh-1.5rem)] lg:rounded-[28px] lg:p-8 [&>div]:px-0">
        <LoadGuard key={page === 'job' ? 'home' : page} message={t('loadFailed')} retry={t('jobs.retry')}><Suspense fallback={<p role="status" className="p-8 text-quiet">{t('loading')}</p>}><Page /></Suspense></LoadGuard>
      </main>
    </div>
  )
}
