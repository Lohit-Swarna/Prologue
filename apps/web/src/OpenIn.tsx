import { draftLinks, eventLinks, MAX_LINK, type AppName, type Draft, type Event } from '@prologue/assistant'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { extrasStore } from './extras.ts'
import { Icon } from './icons.tsx'

/** The apps someone connected, or every one that would do. */
const pick = <T extends AppName>(apps: AppName[], able: readonly T[]): readonly T[] => { const mine = able.filter((a) => apps.includes(a)); return mine.length ? mine : able }
const names = { gmail: 'Gmail', outlook: 'Outlook', calendar: 'Google Calendar' }
const link = (href: string, label: string) => <a key={label} className="button" href={href} target="_blank" rel="noopener noreferrer">{label}<Icon name="out" /></a>

export function DraftButtons({ draft }: { draft: Draft }) {
  const { t } = useTranslation('chat')
  const { apps } = extrasStore.use().value
  const [copied, setCopied] = useState(false)
  const links = draftLinks(draft)
  return <>
    {pick(apps, ['gmail', 'outlook'] as const).map((a) => links[a].length <= MAX_LINK && link(links[a], t('openIn', { app: names[a] })))}
    <button type="button" className="button" onClick={() => void navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`).then(() => setCopied(true), () => undefined)}>{t(copied ? 'copied' : 'copy')}</button>
  </>
}
export function EventButtons({ event }: { event: Event }) {
  const { t } = useTranslation('chat')
  const { apps } = extrasStore.use().value
  const links = eventLinks(event)
  return <>{pick(apps, ['calendar', 'outlook'] as const).map((a) => link(links[a], t('addTo', { app: names[a] })))}</>
}
