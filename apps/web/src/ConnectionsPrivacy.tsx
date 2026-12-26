import { useTranslation } from 'react-i18next'

export default function ConnectionsPrivacy() {
  const { t } = useTranslation('connect')
  return <section className="mt-6 rounded-[28px] bg-soft p-6"><h2>{t('privacyTitle')}</h2><p className="mt-1">{t('privacy')}</p></section>
}
