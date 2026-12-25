import { storageKey } from '@prologue/core'
import { brand } from '../../../brand.config.ts'

export const themes = ['system', 'light', 'dark'] as const
export type Theme = (typeof themes)[number]
const key = storageKey(brand.slug, __DEPLOY_ENV__, 'theme')

export function currentTheme(): Theme {
  const value = document.documentElement.dataset.theme
  return value === 'light' || value === 'dark' ? value : 'system'
}

/** Applies the theme. Returns false if the browser would not save it. */
export function setTheme(theme: Theme): boolean {
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
  try {
    if (theme === 'system') localStorage.removeItem(key)
    else localStorage.setItem(key, theme)
    return true
  } catch {
    return false
  }
}
