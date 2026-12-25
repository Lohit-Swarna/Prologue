import { useEffect, useState } from 'react'
import type { Language } from '@prologue/core'

/** The current time, or null while the page is still the prerendered one. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick)
    const timer = setInterval(tick, 60_000)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [])
  return now
}

/** "3 hours ago" for the last month, then a date. A plain date until the time is known. */
export function when(iso: string, now: number | null, language: Language): string {
  const minutes = now === null ? Infinity : Math.max(0, (now - Date.parse(iso)) / 60_000)
  const relative = new Intl.RelativeTimeFormat(language, { numeric: 'auto' })
  if (minutes < 60) return relative.format(-Math.floor(minutes), 'minute')
  if (minutes < 24 * 60) return relative.format(-Math.floor(minutes / 60), 'hour')
  if (minutes < 30 * 24 * 60) return relative.format(-Math.floor(minutes / 1440), 'day')
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))
}
