import { languageIn, languages, type Language } from '@prologue/core'

export type PageName = 'home' | 'job' | 'profile' | 'practice' | 'saved' | 'privacy' | 'settings' | 'assistant' | 'connections' | 'email' | 'missing'
const paths: Record<string, PageName> = { '': 'home', profile: 'profile', practice: 'practice', saved: 'saved', privacy: 'privacy', settings: 'settings', assistant: 'assistant', connections: 'connections', ...(__NEWSLETTER_URL__ && { email: 'email' as const }) }

const inEach = (pages: string[]) => languages.flatMap((l) => pages.map((p) => (l === 'en' ? p : `${l}/${p}`)))
/** Pages prerendered for search engines and first paint. */
export const publicPages = inEach(['', 'privacy/'])
/** Pages drawn in the browser. Each still has its own file, or the server would answer "not found". */
export const appPages = inEach(['practice/', 'profile/', 'saved/', 'settings/', 'assistant/', 'connections/', ...(__NEWSLETTER_URL__ ? ['email/'] : [])])

/** `pathname` is relative to the site's base and starts with "/". */
export function parseRoute(pathname: string): { language: Language; page: PageName; jobId: string | null } {
  const parts = pathname.split('/').filter(Boolean)
  const language: Language = languageIn(parts[0] === 'en' ? null : parts[0]) ?? 'en'
  if (language !== 'en') parts.shift()
  const [folder, id] = parts
  if (folder === 'jobs' && id && parts.length === 2 && /^[\w.-]+$/.test(id)) return { language, page: 'job', jobId: id }
  return { language, page: paths[parts.join('/')] ?? 'missing', jobId: null }
}

export function pathTo(language: Language, page: 'home' | 'profile' | 'practice' | 'saved' | 'privacy' | 'settings' | 'assistant' | 'connections' | 'email'): string {
  return (language === 'en' ? '/' : `/${language}/`) + (page === 'home' ? '' : `${page}/`)
}
export const pathToJob = (language: Language, id: string): string => `${pathTo(language, 'home')}jobs/${id}/`
