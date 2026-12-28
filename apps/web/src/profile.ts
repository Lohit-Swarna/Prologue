import { canMatch, matchJob, newSetup, restoreSetup, setup, storageKey, type Match, type MatchableJob, type SetupEvent } from '@prologue/core'
import { withIncluded } from '@prologue/skills/names'
import { useMemo } from 'react'
import { brand } from '../../../brand.config.ts'
import { useHome } from './country.ts'
import { stored } from './stored.ts'

export const setupStore = stored('setup', newSetup, restoreSetup)
export const useSetup = setupStore.use
export const send = (event: SetupEvent): Promise<void> => setupStore.update((state) => setup(state, event))

const known = storageKey(brand.slug, __DEPLOY_ENV__, 'known')
/** Notes that there is a resume here, so that boot.js can keep the first screen from flashing past on the next visit. */
export function knownHere(yes: boolean, sure: boolean): void {
  delete document.documentElement.dataset.known
  // Leaving the page while it reads what is saved looks like having nothing saved.
  if (!sure) return
  try { if (yes) localStorage.setItem(known, '1'); else localStorage.removeItem(known) } catch { /* Blocked. The first screen shows for a moment. */ }
}

/** Compares jobs with the profile, or null until there is enough of a profile. */
export function useMatch(): ((job: MatchableJob) => Match) | null {
  const { profile } = useSetup().value
  const home = useHome()
  return useMemo(() => {
    if (!home || !canMatch(profile)) return null
    const seeker = { ...profile, home }
    const known = new WeakMap<MatchableJob, Match>()
    return (job) => {
      const match = known.get(job) ?? matchJob(seeker, job, withIncluded)
      known.set(job, match)
      return match
    }
  }, [profile, home])
}
