import { timeLimits, type Interview } from '@prologue/core'
import { followUpText } from '@prologue/role-packs'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Mascot } from './icons.tsx'
import { act } from './practice.ts'
import { parseRoute } from './routes.ts'
import { speaker, useCanSpeak } from './speaker.ts'

const TICK = 10_000

function Paused({ interview: { id } }: { interview: Interview }) {
  const { t } = useTranslation('practice')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center rounded-[28px] bg-soft px-6 py-16 text-center">
      <Mascot size={72} />
      <h1 ref={heading} tabIndex={-1} className="mt-6 outline-none">{t('paused')}</h1>
      <p className="mt-3 max-w-md text-quiet">{t('pausedBody')}</p>
      <p className="mt-7 flex flex-wrap justify-center gap-2">
        <button type="button" className="button-main" onClick={() => act(id, { type: 'resume', now: Date.now() })}>{t('resume')}</button>
        <button type="button" className="button" onClick={() => act(id, { type: 'stop', now: Date.now() })}>{t('finish')}</button>
      </p>
    </div>
  )
}

/** One question. It starts afresh for each question, so nothing carries over but what was saved. */
function Asking({ interview, aloud }: { interview: Interview; aloud: boolean }) {
  const { t } = useTranslation('practice')
  const { id, follow, turns, at, questions } = interview
  const question = questions[at]
  const text = follow ? followUpText(follow, turns.length) : (question?.text ?? '')
  const [draft, setDraft] = useState(interview.draft)
  const [empty, setEmpty] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const canSpeak = useCanSpeak()
  const heading = useRef<HTMLHeadingElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  const read = () => { setSpeaking(true); speaker.say(text, () => setSpeaking(false)) }
  const first = useRef(aloud ? read : null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    first.current?.()
    return () => speaker.stop()
  }, [])

  const write = (value: string) => { setDraft(value); setEmpty(false); act(id, { type: 'draft', text: value }) }
  const send = () => {
    if (draft.trim()) act(id, { type: 'answer', now: Date.now() })
    else { setEmpty(true); box.current?.focus() }
  }
  const said = follow ? turns.at(-1)?.text : null
  return (
    <>
      <div className="mt-8 flex items-start gap-4 sm:mt-12 sm:gap-6">
        <Mascot size={56} mood={speaking ? 'speaking' : draft ? 'listening' : 'idle'} />
        <div className="min-w-0 flex-1">
          {follow && <p className="mb-1 text-quiet">{t('followUp')}</p>}
          <h1 ref={heading} tabIndex={-1} lang="en" className="text-[clamp(1.6rem,3.4vw,2.4rem)]/[1.2] outline-none">{text}</h1>
          {canSpeak && <button type="button" className="link mt-1 text-quiet" onClick={() => { if (speaking) { speaker.stop(); setSpeaking(false) } else read() }}>{t(speaking ? 'quiet' : 'listen')}</button>}
        </div>
      </div>
      {said && (
        <details className="mt-4 rounded-[20px] bg-soft px-5 py-1"><summary className="tap font-medium">{t('youSaid')}</summary>
          {question && <p lang="en" className="pb-2 text-quiet">{question.text}</p>}<p className="pb-4 break-words whitespace-pre-wrap">{said}</p></details>
      )}
      <label htmlFor="answer" className="mt-7 block font-medium">{t('answer')}</label>
      <textarea id="answer" ref={box} value={draft} onChange={(e) => write(e.target.value)} rows={7} maxLength={8000} placeholder={t('placeholder')} aria-describedby="answer-help"
        className="mt-2 block w-full resize-y rounded-[24px] border border-field bg-sheet p-5 text-lg/relaxed placeholder:text-quiet" />
      <p id="answer-help" role="alert" className="mt-2">{empty ? t('needAnswer') : ''}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="button-main px-8" onClick={send}>{t('send')}</button>
        <button type="button" className="button" onClick={() => act(id, { type: 'skip', now: Date.now() })}>{t('skip')}</button>
      </div>
    </>
  )
}

export function InterviewRoom({ interview, aloud }: { interview: Interview; aloud: boolean }) {
  const { t } = useTranslation('practice')
  const { id, phase, at, questions, activeMs, turns, follow } = interview
  const answering = phase === 'answering'
  useEffect(() => {
    if (!answering) return
    const timer = setInterval(() => act(id, { type: 'tick', now: Date.now() }), TICK)
    return () => clearInterval(timer)
  }, [id, answering])
  // Going to another page of the site pauses. The clock would otherwise run with nobody there.
  useEffect(() => () => {
    if (parseRoute(location.pathname.slice(import.meta.env.BASE_URL.length - 1)).page !== 'practice') act(id, { type: 'pause', now: Date.now() })
  }, [id])
  if (!answering) return <Paused interview={interview} />
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-52">
          <p><span className="font-medium">{t('progress', { at: at + 1, of: questions.length })}</span><span className="ml-3 text-quiet">{t('time', { count: Math.floor(activeMs / 60_000), target: timeLimits(interview).target / 60_000 })}</span></p>
          <progress aria-hidden="true" className="mt-2 block h-1.5 w-full" value={at} max={questions.length} />
        </div>
        <button type="button" className="button" onClick={() => act(id, { type: 'pause', now: Date.now() })}>{t('pause')}</button>
        <button type="button" className="button" onClick={() => act(id, { type: 'stop', now: Date.now() })}>{t('finish')}</button>
      </div>
      <Asking key={`${at}-${turns.length}-${follow}`} interview={interview} aloud={aloud} />
    </div>
  )
}
