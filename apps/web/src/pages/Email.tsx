import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import { AskForm, ChoiceFields } from '../EmailForm.tsx'
import { newsletter, whyRefused, type EmailRefusal, type Kept } from '../newsletter.ts'

interface FromEmail { act: 'confirm' | 'change' | 'leave'; token: string }
/** The part after "#" never reaches a server, so no log has the token. */
function readLink(hash: string): FromEmail | null {
  const [, act, token] = /^#(confirm|change|leave)=(.+)$/.exec(hash) ?? []
  if (!act || !token) return null
  try { return { act: act as FromEmail['act'], token: decodeURIComponent(token) } } catch { return { act: act as FromEmail['act'], token } }
}

function Change({ token, start, fresh, left }: { token: string; start: Kept; fresh: boolean; left: () => void }) {
  const { t } = useTranslation('emails')
  const [value, setValue] = useState(start)
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'needSkill' | EmailRefusal>('idle')
  const save = async () => {
    if (!value.skills.length) { setState('needSkill'); return }
    setState('busy')
    try { setValue(await newsletter.change(token, value)); setState('saved') } catch (e) { setState(whyRefused(e)) }
  }
  const stop = async () => {
    setState('busy')
    try { await newsletter.leave(token); left() } catch (e) { setState(whyRefused(e)) }
  }
  return (
    <>
      <h1>{t(fresh ? 'confirmed' : 'changeTitle')}</h1>
      <p className="mt-3 mb-6 text-lg break-words text-quiet">{fresh && `${t('confirmedBody')} `}{t('changeBody', { email: value.email })}</p>
      <ChoiceFields value={value} change={(part) => { setValue({ ...value, ...part }); setState('idle') }} />
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" className="button-main" disabled={state === 'busy'} onClick={() => void save()}>{t('save')}</button>
        <button type="button" className="button" disabled={state === 'busy'} onClick={() => void stop()}>{t('stop')}</button>
      </div>
      <p role="status" className="mt-3 font-medium">{state === 'idle' || state === 'busy' ? '' : state === 'saved' || state === 'needSkill' ? t(state) : t(`refused.${state}`)}</p>
    </>
  )
}

function Opened({ act, token }: FromEmail) {
  const { t } = useTranslation('emails')
  const [kept, setKept] = useState<{ value: Kept; token: string } | null>(null)
  const [state, setState] = useState<'busy' | 'asking' | 'left' | EmailRefusal>(act === 'confirm' ? 'asking' : 'busy')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    const fail = (e: unknown) => { if (live) setState(whyRefused(e)) }
    // Leaving takes the one click in the email. Joining takes a button here too, because some mail
    // programs open every link by themselves to check it.
    if (act === 'leave') newsletter.leave(token).then(() => { if (live) setState('left') }, fail)
    if (act === 'change') newsletter.read(token).then((value) => { if (live) setKept({ value, token }) }, fail)
    return () => { live = false }
  }, [act, token, attempt])
  const confirm = () => {
    setState('busy')
    newsletter.confirm(token).then(({ token: next, ...value }) => setKept({ value, token: next }), (e: unknown) => setState(whyRefused(e)))
  }
  if (state === 'left') return <div role="status"><h1>{t('leftTitle')}</h1><p className="mt-3 text-lg text-quiet">{t('leftBody')}</p></div>
  if (kept) return <Change token={kept.token} start={kept.value} fresh={act === 'confirm'} left={() => setState('left')} />
  if (state === 'busy') return <p role="status" className="text-quiet">{t('sending')}</p>
  if (state === 'asking') return <><h1>{t('confirmTitle')}</h1><p className="mt-3 text-lg text-quiet">{t('confirmBody')}</p><button type="button" className="button-main mt-6" onClick={confirm}>{t('yes')}</button></>
  const again = state === 'failed'
  return <div role="alert"><h1>{t('changeTitle')}</h1><p className="mt-3 text-lg">{t(`refused.${state}`)}</p>
    {again && <button type="button" className="button mt-5" onClick={() => { if (act === 'confirm') setState('asking'); else { setState('busy'); setAttempt(attempt + 1) } }}>{t('translation:jobs.retry')}</button>}</div>
}

export default function Email() {
  const { hash, pathname, state } = useLocation() as { hash: string; pathname: string; state: { email?: FromEmail } | null }
  const navigate = useNavigate()
  const linked = readLink(hash)
  // Out of the address bar, so that a copied address or a screenshot does not give it away. A refresh still works.
  useEffect(() => { if (linked) void navigate(pathname, { replace: true, state: { email: linked } }) }, [linked, navigate, pathname])
  const link = linked ?? state?.email
  return <div className="mx-auto max-w-2xl">{link ? <Opened key={link.act + link.token} {...link} /> : <AskForm main />}</div>
}
