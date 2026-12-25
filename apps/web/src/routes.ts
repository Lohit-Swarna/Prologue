import type { Language } from './locales.ts'

export type PageName = 'home' | 'privacy' | 'settings' | 'missing'
const paths: Record<string, PageName> = { '': 'home', privacy: 'privacy', settings: 'settings' }

/** Pages prerendered for search engines and first paint. Everything else uses the app shell. */
export const publicPages = ['', 'privacy/', 'hi/', 'hi/privacy/']

/** `pathname` is relative to the site's base and starts with "/". */
export function parseRoute(pathname: string): { language: Language; page: PageName } {
  const parts = pathname.split('/').filter(Boolean)
  const language: Language = parts[0] === 'hi' ? 'hi' : 'en'
  if (language === 'hi') parts.shift()
  return { language, page: paths[parts.join('/')] ?? 'missing' }
}

export function pathTo(language: Language, page: 'home' | 'privacy' | 'settings'): string {
  return (language === 'hi' ? '/hi/' : '/') + (page === 'home' ? '' : `${page}/`)
}
