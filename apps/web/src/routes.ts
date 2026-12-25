import type { Language } from './locales.ts'

export type PageName = 'home' | 'job' | 'profile' | 'practice' | 'saved' | 'privacy' | 'settings' | 'missing'
const paths: Record<string, PageName> = { '': 'home', profile: 'profile', practice: 'practice', saved: 'saved', privacy: 'privacy', settings: 'settings' }

/** Pages prerendered for search engines and first paint. */
export const publicPages = ['', 'privacy/', 'hi/', 'hi/privacy/']
/** Pages drawn in the browser. Each still has its own file, or the server would answer "not found". */
export const appPages = ['practice/', 'profile/', 'saved/', 'settings/'].flatMap((p) => [p, `hi/${p}`])

/** `pathname` is relative to the site's base and starts with "/". */
export function parseRoute(pathname: string): { language: Language; page: PageName; jobId: string | null } {
  const parts = pathname.split('/').filter(Boolean)
  const language: Language = parts[0] === 'hi' ? 'hi' : 'en'
  if (language === 'hi') parts.shift()
  const [folder, id] = parts
  if (folder === 'jobs' && id && parts.length === 2 && /^[\w.-]+$/.test(id)) return { language, page: 'job', jobId: id }
  return { language, page: paths[parts.join('/')] ?? 'missing', jobId: null }
}

export function pathTo(language: Language, page: 'home' | 'profile' | 'practice' | 'saved' | 'privacy' | 'settings'): string {
  return (language === 'hi' ? '/hi/' : '/') + (page === 'home' ? '' : `${page}/`)
}
export const pathToJob = (language: Language, id: string): string => `${pathTo(language, 'home')}jobs/${id}/`
