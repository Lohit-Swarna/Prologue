import { useTranslation } from 'react-i18next'
import { hasOnlineVoice } from './ai.ts'

/** What happens to answers when someone chooses the AI interviewer. */
export default function AiPrivacy() {
  const { t } = useTranslation('practice')
  return (
    <>
    <section className="mt-6 rounded-[28px] bg-soft p-6">
      <h2>{t('ai.whereTitle')}</h2>
      <ul className="mt-1 list-disc pl-5">{(['here', 'sent', 'notSent', 'kept', 'counted'] as const).map((k) => <li key={k} className="py-0.5">{t(`ai.where.${k}`)}</li>)}</ul>
    </section>
    {hasOnlineVoice && <section className="mt-6 rounded-[28px] bg-soft p-6"><h2>{t('voice.whereTitle')}</h2><p className="mt-1">{t('voice.sent')} {t('ai.where.counted')}</p></section>}
    </>
  )
}
