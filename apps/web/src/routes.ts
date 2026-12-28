import { languageIn, languages, type Language } from '@prologue/core'

/** Parts that are ready but put away, so that finding a job comes first. EXTRAS=true brings them back. */
const extras = __EXTRAS__ ? ['assistant', 'connections'] as const : []

export type PageName = 'home' | 'browse' | 'job' | 'profile' | 'practice' | 'saved' | 'privacy' | 'settings' | 'assistant' | 'connections' | 'email' | 'missing'
const paths: Record<string, PageName> = { '': 'home', jobs: 'browse', profile: 'profile', practice: 'practice', saved: 'saved', privacy: 'privacy', settings: 'settings', ...Object.fromEntries(extras.map((name) => [name, name])), ...(__NEWSLETTER_URL__ && { email: 'email' as const }) }

const inEach = (pages: string[]) => languages.flatMap((l) => pages.map((p) => (l === 'en' ? p : `${l}/${p}`)))
/** Pages prerendered for search engines and first paint. */
export const publicPages = inEach(['', 'jobs/', 'privacy/'])
/** Pages drawn in the browser. Each still has its own file, or the server would answer "not found". */
export const appPages = inEach(['practice/', 'profile/', 'saved/', 'settings/', ...extras.map((name) => `${name}/`), ...(__NEWSLETTER_URL__ ? ['email/'] : [])])

/** `pathname` is relative to the site's base and starts with "/". */
export function parseRoute(pathname: string): { language: Language; page: PageName; jobId: string | null } {
  const parts = pathname.split('/').filter(Boolean)
  const language: Language = languageIn(parts[0] === 'en' ? null : parts[0]) ?? 'en'
  if (language !== 'en') parts.shift()
  const [folder, id] = parts
  if (folder === 'jobs' && id && parts.length === 2 && /^[\w.-]+$/.test(id)) return { language, page: 'job', jobId: id }
  return { language, page: paths[parts.join('/')] ?? 'missing', jobId: null }
}

export function pathTo(language: Language, page: 'home' | 'browse' | 'profile' | 'practice' | 'saved' | 'privacy' | 'settings' | 'assistant' | 'connections' | 'email'): string {
  return (language === 'en' ? '/' : `/${language}/`) + (page === 'home' ? '' : page === 'browse' ? 'jobs/' : `${page}/`)
}
export const pathToJob = (language: Language, id: string): string => `${pathTo(language, 'browse')}${id}/`
