import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { AskForm } from './EmailForm.tsx'
import { cardStore, mayAsk, notNow, noteVisit } from './newsletter.ts'
import { useSetup } from './profile.ts'
import { parseRoute } from './routes.ts'
import { useTracker } from './tracker.ts'

/** Offers jobs by email, inside the page and never over it, once someone has got something from the site. */
export default function EmailCard() {
  const { page, jobId } = parseRoute(useLocation().pathname)
  const memory = cardStore.use()
  const setup = useSetup()
  const { entries } = useTracker()
  const [now] = useState(() => Date.now())
  // Stays after sending, to say what happens next.
  const [sent, setSent] = useState(false)
  useEffect(() => { void cardStore.update((m) => noteVisit(m, now, jobId)) }, [now, jobId])
  if (!memory.ready || !setup.ready) return null
  const reason = { saved: Object.values(entries).some((e) => e.state), practised: page === 'practice' }
  if (!sent && !mayAsk(memory.value, now, reason)) return null
  const refuse = () => {
    document.getElementById('main')?.focus({ preventScroll: true })
    void cardStore.update((m) => notNow(m, Date.now()))
  }
  return <section className="my-6 rounded-[28px] bg-soft p-5 sm:p-7 print:hidden"><AskForm refuse={refuse} done={() => setSent(true)} /></section>
}
