/**
 * The path the app was asked for, carried through the shell page as `?p=`.
 * Returns null unless it is a plain path inside `base`.
 */
export function restoredPath(search: string, base: string): string | null {
  const path = new URLSearchParams(search).get('p')
  if (path === null) return null
  const origin = 'https://host.invalid'
  let url: URL
  try {
    url = new URL(base + path, origin)
  } catch {
    return null
  }
  if (url.origin !== origin || !url.pathname.startsWith(base)) return null
  return url.pathname + url.search + url.hash
}
