import { serversIn, type MailName } from '@prologue/assistant'
import type { Card } from '@prologue/assistant/chat'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { answer, choose, newChat, say, stop, useTalk, type Entry } from '../assistant.ts'
import { extrasStore, mailToken, useSecrets } from '../extras.ts'
import { Icon, Mascot } from '../icons.tsx'
import { CompanyTile } from '../JobCard.tsx'
import { DraftButtons, EventButtons } from '../OpenIn.tsx'
import { parseRoute, pathTo, pathToJob } from '../routes.ts'

/** Paragraphs and lists, always as text. */
function Words({ text }: { text: string }) {
  const parts: { list: boolean; rows: string[] }[] = []
  for (const row of text.replaceAll('**', '').split('\n')) {
    const list = /^\s*[-*•] /.test(row)
    const last = parts.at(-1)
    if (!row.trim()) { parts.push({ list: false, rows: [] }); continue }
    if (last && last.list === list && last.rows.length) last.rows.push(row)
    else parts.push({ list, rows: [row] })
  }
  return <div className="grid gap-2.5 break-words">{parts.filter((p) => p.rows.length).map((p, i) => (p.list
    ? <ul key={i} className="list-disc pl-5">{p.rows.map((r, j) => <li key={j}>{r.replace(/^\s*[-*•] /, '')}</li>)}</ul>
    : <p key={i} className="whitespace-pre-line">{p.rows.join('\n')}</p>))}</div>
}

function CardView({ card }: { card: Card }) {
  const { t, i18n } = useTranslation('chat')
  const { language } = parseRoute(useLocation().pathname)
  if (card.kind === 'jobs') return (
    <ul className="grid gap-2">{card.jobs.map((job) => (
      <li key={job.id} className="flex items-center gap-3 rounded-[20px] border border-line p-3"><CompanyTile name={job.company} />
        <div className="min-w-0"><Link to={pathToJob(language, job.id)} className="font-semibold break-words hover:underline">{job.title}</Link><p className="truncate text-quiet">{[job.company, ...job.places.slice(0, 2)].join(', ')}</p></div></li>))}</ul>
  )
  const { title, body } = card.kind === 'draft'
    ? { title: card.draft.subject, body: card.draft.body }
    : { title: card.event.title, body: [new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full', timeStyle: 'short' }).format(new Date(card.event.start ?? 0)), card.event.notes].filter(Boolean).join('\n') }
  return (
    <div className="rounded-[24px] border border-line p-5">
      <p className="text-sm text-quiet">{t(card.kind === 'draft' ? 'draft' : 'event')}{card.kind === 'draft' && card.draft.to && `: ${card.draft.to}`}</p>
      <h3 className="mt-1 font-semibold break-words">{title}</h3>
      <p className="mt-2 break-words whitespace-pre-line">{body}</p>
      <div className="mt-4 flex flex-wrap gap-2">{card.kind === 'draft' ? <DraftButtons draft={card.draft} /> : <EventButtons event={card.event} />}</div>
    </div>
  )
}

const ours = ['search_jobs', 'read_job', 'read_profile', 'list_saved_jobs', 'use_skill', 'search_mail', 'read_mail'] as const

function EntryView({ entry }: { entry: Entry }) {
  const { t } = useTranslation('chat')
  if (entry.type === 'me') return <div className="ml-auto max-w-[85%] rounded-[24px] rounded-br-md bg-soft px-5 py-3 break-words whitespace-pre-line"><span className="sr-only">{t('you')}: </span>{entry.text}</div>
  if (entry.type === 'said') return entry.text.trim() ? <Words text={entry.text} /> : null
  if (entry.type === 'card') return <CardView card={entry.card} />
  if (entry.type === 'step') {
    const name = ours.find((n) => n === entry.name)
    return entry.server || name ? <p className="flex items-center gap-2 text-sm text-quiet"><Icon name={entry.server ? 'connections' : name?.endsWith('mail') ? 'mail' : name === 'read_profile' ? 'profile' : name === 'use_skill' ? 'practice' : 'search'} />{entry.server ? t('usedServer', { name: entry.server, tool: entry.name }) : t(`steps.${name ?? 'read_job'}`)}</p> : null
  }
  const { change: { jobs, state }, answer: said } = entry
  return (
    <div role="group" aria-label={t('ask')} className="rounded-[24px] border border-ink p-5">
      <p className="font-semibold">{state ? t('askState', { state: t(`translation:saved.states.${state}`) }) : t('askRemove')}</p>
      <ul className="mt-2 list-disc pl-5">{jobs.map((j) => <li key={j.id}>{j.title}, {j.company}</li>)}</ul>
      {said === null ? <div className="mt-4 flex gap-2"><button type="button" className="button-main" onClick={() => answer(true)}>{t('yes')}</button><button type="button" className="button" onClick={() => answer(false)}>{t('no')}</button></div>
        : <p className="mt-3 text-quiet">{t(said ? 'saidYes' : 'saidNo')}</p>}
    </div>
  )
}

function SourcePicker() {
  const { t } = useTranslation('chat')
  const { sources, started } = useTalk()
  const { value: extras } = extrasStore.use()
  useSecrets()
  const boxes = (['gmail', 'outlook'] as MailName[]).filter((m) => mailToken(m))
  const servers = serversIn(extras).map((s) => s.name)
  if (!boxes.length && !servers.length) return null
  return (
    <fieldset disabled={started} className="disabled:opacity-60">
      <legend className="text-sm text-quiet">{t(started ? 'sourcesFixed' : 'sources')}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {boxes.map((m) => <label key={m} className="chip"><input type="checkbox" className="sr-only" checked={sources.mail === m} onChange={() => choose({ mail: sources.mail === m ? null : m, servers: [] })} />{m === 'gmail' ? 'Gmail' : 'Outlook'}</label>)}
        {servers.map((s) => <label key={s} className="chip"><input type="checkbox" className="sr-only" checked={sources.servers.includes(s)} onChange={() => choose({ mail: null, servers: sources.servers.includes(s) ? sources.servers.filter((x) => x !== s) : [...sources.servers, s] })} />{s}</label>)}
      </div>
      {boxes.length > 0 && servers.length > 0 && <p className="mt-1 text-sm text-quiet">{t('notBoth')}</p>}
    </fieldset>
  )
}

export default function Assistant() {
  const { t, i18n } = useTranslation('chat')
  const { language } = parseRoute(useLocation().pathname)
  const { claude } = useSecrets()
  const talk = useTalk()
  const [typed, setTyped] = useState(talk.unsent)
  const [shownUnsent, setShownUnsent] = useState(talk.unsent)
  // A message that failed goes back into the box, unless something new is there.
  if (talk.unsent !== shownUnsent) { setShownUnsent(talk.unsent); if (talk.unsent && !typed) setTyped(talk.unsent) }
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (talk.entries.length) end.current?.scrollIntoView({ block: 'end' }) }, [talk.entries.length])

  if (!claude) return (
    <div className="mx-auto max-w-2xl">
      <Mascot size={56} />
      <h1 className="mt-4">{t('heading')}</h1>
      <p className="mt-3 text-lg text-quiet">{t('intro')}</p>
      <ul className="mt-6 grid gap-2">{(['one', 'two', 'three', 'four'] as const).map((k) => <li key={k} className="rounded-[20px] bg-soft px-5 py-3">{t(`ideas.${k}`)}</li>)}</ul>
      <p className="mt-6">{t('needKey')}</p>
      <Link to={pathTo(language, 'connections')} className="button-main mt-4">{t('connect')}</Link>
      <p className="mt-6 flex items-start gap-2.5 text-quiet"><Icon name="privacy" /><span>{t('private')}</span></p>
    </div>
  )
  const send = (text: string) => { if (!text.trim() || talk.busy) return; setTyped(''); void say(text.trim(), language) }
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); send(typed) } }
  const cost = new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-12rem)] max-w-3xl flex-col lg:min-h-[calc(100dvh-6rem)]">
      <div className="flex items-center gap-3">
        <Mascot size={44} mood={talk.busy ? 'thinking' : 'idle'} /><h1 className="flex-1 text-[2rem]">{t('heading')}</h1>
        {talk.entries.length > 0 && <button type="button" className="button" onClick={() => { newChat(); setTyped('') }}>{t('new')}</button>}
      </div>
      {!talk.entries.length && <div className="mt-6"><p className="text-quiet">{t('start')}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{(['one', 'two', 'three', 'four'] as const).map((k) => <button key={k} type="button" className="rounded-[20px] border border-line px-5 py-4 text-left hover:border-field" onClick={() => send(t(`ideas.${k}`))}>{t(`ideas.${k}`)}</button>)}</div></div>}
      <div role="log" aria-label={t('log')} aria-busy={talk.busy} className="mt-6 grid gap-5">{talk.entries.map((e, i) => <EntryView key={i} entry={e} />)}</div>
      <p role="status" className="mt-4 text-quiet empty:hidden">{talk.busy && !talk.entries.some((e) => e.type === 'ask' && e.answer === null) ? t('working') : ''}</p>
      {talk.problem && <p role="alert" className="mt-4 rounded-2xl bg-dawn px-4 py-3 text-on-dawn">{t(`problems.${talk.problem}`)}</p>}
      <div className="sticky bottom-[5.5rem] mt-auto bg-sheet pt-4 lg:bottom-0 lg:pb-2">
        <SourcePicker />
        <form className="mt-3 flex items-end gap-2 rounded-[28px] border border-field bg-sheet p-2 pl-5 shadow-float focus-within:border-ink" onSubmit={(e) => { e.preventDefault(); send(typed) }}>
          <textarea aria-label={t('message')} placeholder={t('message')} rows={1} maxLength={8000} value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={onKey} className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent py-2.5 outline-none placeholder:text-quiet" />
          {talk.busy ? <button type="button" className="button" onClick={stop}><Icon name="stop" />{t('stop')}</button> : <button type="submit" className="button-main">{t('send')}</button>}
        </form>
        <p className="mt-2 text-center text-sm text-quiet">{t('note')}{talk.cost > 0 && ` ${t('cost', { cost: talk.cost < 0.01 ? `<${cost.format(0.01)}` : cost.format(talk.cost) })}`}</p>
      </div>
      <div ref={end} className="scroll-mb-40" />
    </div>
  )
}
