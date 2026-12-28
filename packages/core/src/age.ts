/** Jobs this many days old count as new. */
export const RECENT_DAYS = 3
/** With fewer new jobs than this, earlier ones follow them. */
export const ENOUGH_RECENT = 10
/** Older than this is never shown. */
export const OLDEST_DAYS = 14

interface Dated { postedAt: string | null; firstSeen: string }
const within = (job: Dated, days: number, now: number) => now - Date.parse(job.postedAt ?? job.firstSeen) <= days * 86_400_000
export const notTooOld = <J extends Dated>(jobs: J[], now: number): J[] => jobs.filter((j) => within(j, OLDEST_DAYS, now))

/** New jobs, and earlier ones only when there are few new. Both keep the order given. */
export function byAge<J extends Dated>(jobs: J[], now: number): { recent: J[]; earlier: J[] } {
  const recent = jobs.filter((j) => within(j, RECENT_DAYS, now))
  return { recent, earlier: recent.length >= ENOUGH_RECENT ? [] : notTooOld(jobs, now).filter((j) => !recent.includes(j)) }
}
