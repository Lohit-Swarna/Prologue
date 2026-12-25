import { useTranslation } from 'react-i18next'

/** What happens to an address when someone asks for jobs by email. */
export default function EmailPrivacy() {
  const { t } = useTranslation('emails')
  return <section className="mt-6 rounded-[28px] bg-soft p-6"><h2>{t('translation:nav.email')}</h2><p className="mt-1">{t('privacy')}</p></section>
}
