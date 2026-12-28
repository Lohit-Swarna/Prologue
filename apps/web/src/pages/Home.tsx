import { canMatch } from '@prologue/core'
import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Landing } from '../Landing.tsx'
import { knownHere, useSetup } from '../profile.ts'
import { parseRoute, pathTo } from '../routes.ts'
import { Jobs } from './Jobs.tsx'

/** Jobs that fit someone, or the first screen until there is a resume. All jobs, and one job, are here too. */
export function Home() {
  const { pathname, search } = useLocation()
  const { language, page } = parseRoute(pathname)
  const { value: { profile }, ready, saving } = useSetup()
  const known = ready && canMatch(profile)
  useEffect(() => { if (ready) knownHere(known, saving === 'ok') }, [ready, known, saving])
  if (page === 'home' && !known) {
    // Addresses with filters used to be here, and people shared them.
    if (ready && /[?&](q|skills|stage|place|pay|days)=/.test(search)) return <Navigate to={{ pathname: pathTo(language, 'browse'), search }} replace />
    return <Landing />
  }
  return <Jobs />
}
