import { joinSpeech, timeLimits, type Interview } from '@prologue/core'
import { followUpText } from '@prologue/role-packs'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Mascot } from './icons.tsx'
import { wordsFor } from './ai.ts'
import { act } from './practice.ts'
import { parseRoute } from './routes.ts'
import { speaker, useCanSpeak } from './speaker.ts'
import { useHearing, useVoice, voice, voiceSupported } from './voice.ts'
import { VoiceInput } from './VoiceInput.tsx'

const TICK = 10_000

function Paused({ interview: { id, draft } }: { interview: Interview }) {
  const { t } = useTranslation('practice')
  useHearing((text) => act(id, { type: 'draft', text: joinSpeech(draft, text) }))
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center rounded-[28px] bg-soft px-6 py-16 text-center">
      <Mascot size={72} />
      <h1 ref={heading} tabIndex={-1} className="mt-6 outline-none">{t('paused')}</h1>
      <p className="mt-3 max-w-md text-quiet">{t('pausedBody')}</p>
      <p className="mt-7 flex flex-wrap justify-center gap-2">
        <button type="button" className="button-main" onClick={() => act(id, { type: 'resume', now: Date.now() })}>{t('resume')}</button>
        <button type="button" className="button" onClick={() => void voice.stop().then(() => act(id, { type: 'stop', now: Date.now() }))}>{t('finish')}</button>
      </p>
    </div>
  )
}

/** One question. It starts afresh for each question, so nothing carries over but what was saved. */
function Asking({ interview, aloud }: { interview: Interview; aloud: boolean }) {
  const { t } = useTranslation('practice')
  const { id, follow, turns, at, questions } = interview
  const question = questions[at]
  const text = follow ? (interview.wording?.is === 'ready' ? interview.wording.text : followUpText(follow, turns.length)) : (question?.text ?? '')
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

  const { status } = useVoice()
  // Speech arrives later than it was said, so it is added to the newest text, not to what was here then.
  const latest = useRef(interview.draft)
  const write = (value: string) => { latest.current = value; setDraft(value); setEmpty(false); act(id, { type: 'draft', text: value }) }
  useHearing((text) => write(joinSpeech(latest.current, text)))
  const send = async () => {
    // If the last words could not be written down, the page says so and the answer stays here.
    if (!(await voice.stop())) return
    if (latest.current.trim()) act(id, { type: 'answer', now: Date.now() })
    else { setEmpty(true); box.current?.focus() }
  }
  const said = follow ? turns.at(-1)?.text : null
  return (
    <>
      <div className="mt-6 flex items-start gap-4 sm:mt-12 sm:gap-6">
        <Mascot size={56} mood={speaking ? 'speaking' : status === 'writing' ? 'thinking' : status === 'listening' ? 'listening' : 'idle'} />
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
      <label htmlFor="answer" className="mt-5 block font-medium sm:mt-7">{t('answer')}</label>
      <textarea id="answer" ref={box} value={draft} onChange={(e) => write(e.target.value)} rows={5} maxLength={8000} placeholder={t('placeholder')} aria-describedby="answer-help"
        className="mt-2 block w-full resize-y rounded-[24px] border border-field bg-sheet p-5 text-lg/relaxed placeholder:text-quiet" />
      <p id="answer-help" role="alert" className="mt-2 empty:hidden">{empty ? t('needAnswer') : ''}</p>
      {voiceSupported && <div className="mt-3"><VoiceInput online={interview.voice !== null} toDevice={() => { voice.expect(interview.answersIn); act(id, { type: 'voiceHere' }) }} /></div>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="button-main px-8" onClick={() => void send()}>{t('send')}</button>
        <button type="button" className="button" onClick={() => { voice.drop(); act(id, { type: 'skip', now: Date.now() }) }}>{t('skip')}</button>
      </div>
    </>
  )
}

/** While the AI puts a follow-up into words. If that takes too long, the prepared one is asked. */
function Thinking({ interview }: { interview: Interview }) {
  const { t } = useTranslation('practice')
  const ask = useEffectEvent((signal: AbortSignal) => {
    const { id, follow, turns } = interview
    if (follow) void wordsFor(interview, follow, signal).then((text) => { if (!signal.aborted) act(id, { type: 'worded', text, turn: turns.length }) })
  })
  useEffect(() => {
    const stop = new AbortController()
    ask(stop.signal)
    return () => stop.abort()
  }, [])
  return <div className="mt-6 flex items-center gap-4 sm:mt-12 sm:gap-6"><Mascot size={56} mood="thinking" /><p role="status" className="text-lg text-quiet">{t('ai.thinking')}</p></div>
}

export function InterviewRoom({ interview, aloud }: { interview: Interview; aloud: boolean }) {
  const { t } = useTranslation('practice')
  const { id, phase, at, questions, activeMs, turns, follow } = interview
  const minutes = Math.floor(activeMs / 60_000)
  const answering = phase === 'answering'
  const tick = useEffectEvent(() => {
    // Just before the end the microphone stops, so that there is time to write down the last words.
    if (activeMs + 2 * TICK >= timeLimits(interview).stop) void voice.stop()
    act(id, { type: 'tick', now: Date.now() })
  })
  useEffect(() => {
    if (!answering) return
    const timer = setInterval(() => tick(), TICK)
    // However the answering ends, the microphone does not stay on.
    return () => { clearInterval(timer); void voice.stop() }
  }, [id, answering])
  useEffect(() => voice.expect(interview.answersIn, interview.voice), [interview.answersIn, interview.voice])
  // Going to another page of the site pauses. The clock would otherwise run with nobody there.
  useEffect(() => () => {
    if (parseRoute(location.pathname.slice(import.meta.env.BASE_URL.length - 1)).page !== 'practice') act(id, { type: 'pause', now: Date.now() })
  }, [id])
  if (!answering) return <Paused interview={interview} />
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p><span className="font-medium">{t('progress', { at: at + 1, of: questions.length })}</span><span className="ml-3 inline-block text-quiet">{t(minutes ? 'time' : 'timeStart', { count: minutes, target: timeLimits(interview).target / 60_000 })}</span></p>
          <progress aria-hidden="true" className="mt-2 block h-1.5 w-full" value={at} max={questions.length} />
        </div>
        <button type="button" className="button" onClick={() => act(id, { type: 'pause', now: Date.now() })}>{t('pause')}</button>
      </div>
      {interview.wording?.is === 'waiting' ? <Thinking key={turns.length} interview={interview} /> : <Asking key={`${at}-${turns.length}-${follow}`} interview={interview} aloud={aloud} />}
    </div>
  )
}
