import { answersTo, type Interview, type Question } from '@prologue/core'
import { rubricFor } from '@prologue/role-packs'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AiRefused, engineFor, type Refused } from './ai.ts'
import { act } from './practice.ts'

/** Answers being read now, so that opening the page again does not ask, and pay, twice. */
const underWay = new Map<string, Promise<void>>()
function judge({ id, session, answersIn }: Interview, question: string, answers: ReturnType<typeof answersTo>): Promise<void> {
  const key = `${id} ${question}`
  const work = underWay.get(key) ?? (session ? engineFor(session).judge({ question, language: answersIn, answers }) : Promise.reject(new AiRefused('ended')))
    .then((judgement) => act(id, { type: 'judged', question, judgement })).finally(() => underWay.delete(key))
  underWay.set(key, work)
  return work
}

/** What the AI says about the answers to one question. `before` is the level from an earlier interview. */
export function Feedback({ interview, question, before }: { interview: Interview; question: Question; before: number | null }) {
  const { t } = useTranslation('practice')
  const { id, answersIn, judged, disputed, role, stage } = interview
  const said = judged[question.id]
  const [refused, setRefused] = useState<Refused | null>(null)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (said) return
    let here = true
    judge(interview, question.id, answersTo(interview, question.id)).catch((e: unknown) => { if (here) setRefused(e instanceof AiRefused ? e.why : 'failed') })
    return () => { here = false }
    // The answers can no longer change here, so only a new try asks again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, said, tries])

  if (!said) return (
    <div className="mt-6 rounded-[22px] bg-mint p-5 text-on-mint">
      <p role="status">{t(refused ? `ai.refused.${refused}` : 'ai.reading')}</p>
      {refused === 'failed' && <button type="button" className="button mt-3 print:hidden" onClick={() => { setRefused(null); setTries(tries + 1) }}>{t('ai.retry')}</button>}
    </div>
  )
  const { score } = said
  if (score === null) return <div className="mt-6 rounded-[22px] bg-mint p-5 text-on-mint"><h3 className="font-medium">{t('ai.none')}</h3><p className="mt-1">{t('ai.noneBody')}</p></div>
  const wrong = disputed.includes(question.id)
  return (
    <div className="mt-6 rounded-[22px] bg-mint p-5 text-on-mint">
      <h3 className="flex flex-wrap items-center gap-x-4 gap-y-1 text-lg font-semibold">
        <span className={wrong ? 'line-through' : ''}>{t('ai.level', { score, name: t(`ai.names.${score}`) })}</span>
        {!wrong && <span aria-hidden="true" className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <span key={n} className={`size-3 rounded-full border border-current ${n <= score ? 'bg-current' : ''}`} />)}</span>}
      </h3>
      {before !== null && !wrong && <p>{t('ai.before', { score: before })}</p>}
      <p lang="en" className="mt-1">{rubricFor(role, stage)[score - 1]}</p>
      <blockquote className="mt-4 border-l-4 border-current pl-4 break-words"><p className="font-medium">{t('ai.quote')}</p>“{said.quote}”</blockquote>
      <dl lang={answersIn} className="mt-4 grid gap-3 break-words">
        {(['worked', 'missing', 'stronger', 'practise'] as const).map((name) => said[name] && <div key={name}><dt className="font-medium">{t(`ai.${name}`)}</dt><dd>{said[name]}</dd></div>)}
      </dl>
      <button type="button" aria-pressed={wrong} className="button mt-4 print:hidden" onClick={() => act(id, { type: 'dispute', question: question.id })}>{t('ai.wrong')}</button>
      <p role="status" className="mt-2 empty:hidden">{wrong ? t('ai.marked') : ''}</p>
    </div>
  )
}
