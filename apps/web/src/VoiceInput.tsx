import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from './icons.tsx'
import { speaker } from './speaker.ts'
import { modelIsHere, useVoice, voice } from './voice.ts'

/** A button to speak instead of typing. The words arrive as text, which can be changed. */
export function VoiceInput({ online = false, toDevice }: { online?: boolean; toDevice?: () => void }) {
  const { t } = useTranslation('practice')
  const { status, progress, level, problem, slow } = useVoice()
  const [here, setHere] = useState(true)
  useEffect(() => { void modelIsHere().then(setHere) }, [status])
  const listening = status === 'listening'
  const size = Math.round(__SPEECH_BYTES__ / 1e6)
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className={listening ? 'button-main' : 'button'} disabled={status === 'starting' || status === 'writing'}
          onClick={() => { speaker.stop(); void (listening ? voice.stop() : voice.start()) }}>
          <Icon name={listening ? 'stop' : 'microphone'} />{t(listening ? 'voice.stop' : 'voice.speak')}
        </button>
        {listening && <span role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)} aria-label={t('voice.level')}><progress aria-hidden="true" className="block h-1.5 w-28" value={level} max={1} /></span>}
        <p role="status" className="text-quiet">{status === 'idle' ? '' : t(`voice.${status}`)}</p>
      </div>
      {progress !== null && progress < 1 && status !== 'idle' && (
        <div className="mt-3 max-w-md"><p id="speech-progress" className="text-quiet">{t('voice.loading', { size })}</p><progress aria-labelledby="speech-progress" className="mt-2 block h-1.5 w-full" value={progress} max={1} /></div>
      )}
      {!online && !here && status === 'idle' && !problem && <p className="mt-2 text-quiet">{t('voice.size', { size })}</p>}
      {slow && <p className="mt-2 text-quiet">{t('voice.slow')}</p>}
      {problem && (
        <div role="alert" className="mt-3 rounded-[20px] bg-dawn px-5 py-3 text-on-dawn">
          <p>{t(problem === 'online' ? 'voice.onlineProblem' : `voice.${problem}`)}</p>
          {(problem === 'model' || problem === 'online') && <button type="button" className="tap mr-5 font-medium underline underline-offset-4" onClick={() => void voice.retry()}>{t('voice.retry')}</button>}
          {problem === 'online' && toDevice && <button type="button" className="tap font-medium underline underline-offset-4" onClick={() => { toDevice(); void voice.retry() }}>{t('voice.useDevice', { size })}</button>}
        </div>
      )}
    </div>
  )
}
