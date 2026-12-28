import type { CvProblem } from '@prologue/core'
import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { send } from './profile.ts'
import { parseRoute, pathTo } from './routes.ts'

/** The reader is large, so it loads only when someone picks a file. Says whether it could be read. */
async function open(file: File): Promise<boolean> {
  await send({ type: 'chooseCv' })
  let problem: CvProblem = 'load'
  try {
    const { CvError, readFacts } = await import('./cv-reader.ts')
    try {
      const facts = await readFacts(file)
      await send({ type: 'cvRead', name: file.name.slice(0, 120), facts })
      return true
    } catch (error) {
      problem = error instanceof CvError ? error.problem : 'broken'
    }
  } catch { /* The reader itself did not load. */ }
  await send({ type: 'cvFailed', problem })
  return false
}

/** Picks a resume, reads it here, then shows what was found. */
export function UploadResume({ children, className }: { children: ReactNode; className: string }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const box = useRef<HTMLInputElement>(null)
  const take = async () => {
    const file = box.current?.files?.[0]
    if (!file || !box.current) return
    box.current.value = ''
    const from = location.pathname
    // Someone who has gone elsewhere in the meantime is not pulled back.
    if (await open(file) && location.pathname === from) await navigate(pathTo(parseRoute(pathname).language, 'profile'))
  }
  // A file picked before the page had started is not lost.
  const early = useEffectEvent(() => void take())
  useEffect(() => early(), [])
  return (
    <label className={`${className} relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
      {children}
      <input ref={box} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" onChange={() => void take()} />
    </label>
  )
}
