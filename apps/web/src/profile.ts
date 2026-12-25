import { canMatch, matchJob, newSetup, restoreSetup, setup, type Match, type MatchableJob, type SetupEvent } from '@prologue/core'
import { withIncluded } from '@prologue/skills/names'
import { useMemo } from 'react'
import { useHome } from './country.ts'
import { stored } from './stored.ts'

export const setupStore = stored('setup', newSetup, restoreSetup)
export const useSetup = setupStore.use
export const send = (event: SetupEvent): void => { void setupStore.update((state) => setup(state, event)) }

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
