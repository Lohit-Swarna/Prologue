import { homeIn, newSetup, restorePast, restorePractice, restoreSetup } from '@prologue/core'
import { brand } from '../../../brand.config.ts'
import { readExtras } from '@prologue/assistant'
import { extrasStore } from './extras.ts'
import { currentHome, setHome } from './country.ts'
import { pastStore, practiceStore } from './practice.ts'
import { setupStore } from './profile.ts'
import { currentTheme, setTheme, themes, type Theme } from './theme.ts'
import { readTracker } from './tracked.ts'
import { trackerStore } from './tracker.ts'

const MAX_SIZE = 20 * 1024 * 1024

/** Everything a person would want on another device, as a file. */
export async function downloadData(): Promise<void> {
  const data = { app: brand.slug, version: 1, saved: new Date().toISOString(), theme: currentTheme(), country: currentHome(), setup: await setupStore.read(), extras: await extrasStore.read(), tracker: await trackerStore.read(), practice: await practiceStore.read(), interviews: await pastStore.read() }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  link.download = `${brand.slug}-data.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

/** Replaces what is here with a downloaded file. Returns the theme it set, or null if the file is not one of ours. */
export async function loadData(file: File): Promise<Theme | null> {
  if (file.size > MAX_SIZE) return null
  let data: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(await file.text())
    if (typeof parsed !== 'object' || parsed === null) return null
    data = parsed as Record<string, unknown>
  } catch { return null }
  if (data.app !== brand.slug || data.version !== 1) return null
  const theme = themes.find((name) => name === data.theme) ?? 'system'
  setTheme(theme)
  const home = homeIn(data.country)
  if (home) setHome(home)
  await setupStore.update(() => ({ ...newSetup, ...restoreSetup(data.setup) }))
  await extrasStore.update(() => readExtras(data.extras))
  await trackerStore.update(() => readTracker(data.tracker))
  await practiceStore.update(() => restorePractice(data.practice))
  await pastStore.update(() => restorePast(data.interviews))
  return theme
}
