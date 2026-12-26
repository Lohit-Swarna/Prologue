export interface Draft { to: string; subject: string; body: string }
export interface Event { title: string; /** ISO time, or null to choose it in the calendar. */ start: string | null; minutes: number; notes: string }

const address = (base: string, values: Record<string, string>) => `${base}?${Object.entries(values).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`
/** Longer addresses are refused by mail sites. The whole draft can still be copied. */
export const MAX_LINK = 6000

/** Opens a filled-in draft in someone's own mail. They read it and send it, or not. */
export const draftLinks = ({ to, subject, body }: Draft) => ({
  gmail: address('https://mail.google.com/mail/', { view: 'cm', fs: '1', to, su: subject, body }),
  outlook: address('https://outlook.live.com/mail/0/deeplink/compose', { to, subject, body }),
})
const compact = (time: number) => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, '')
export function eventLinks({ title, start, minutes, notes }: Event) {
  const from = start === null ? NaN : Date.parse(start)
  const until = from + minutes * 60_000
  const known = !Number.isNaN(from)
  return {
    calendar: address('https://calendar.google.com/calendar/render', { action: 'TEMPLATE', text: title, details: notes, dates: known ? `${compact(from)}/${compact(until)}` : '' }),
    outlook: address('https://outlook.live.com/calendar/0/deeplink/compose', { subject: title, body: notes, startdt: known ? new Date(from).toISOString() : '', enddt: known ? new Date(until).toISOString() : '' }),
  }
}
