import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import en from './locales/practice.en.json'
import hi from './locales/practice.hi.json'
import { parseRoute } from './routes.ts'

/** What happens to answers when someone chooses the AI interviewer. */
export default function AiPrivacy() {
  const { i18n } = useTranslation()
  const { language } = parseRoute(useLocation().pathname)
  if (!i18n.hasResourceBundle(language, 'practice')) i18n.addResourceBundle(language, 'practice', language === 'hi' ? hi : en)
  const { t } = useTranslation('practice')
  return (
    <section className="mt-6 rounded-[28px] bg-soft p-6">
      <h2>{t('ai.whereTitle')}</h2>
      <ul className="mt-1 list-disc pl-5">{(['here', 'sent', 'notSent', 'kept', 'counted'] as const).map((k) => <li key={k} className="py-0.5">{t(`ai.where.${k}`)}</li>)}</ul>
    </section>
  )
}
