import { useTranslation } from 'react-i18next'

export function Privacy() {
  const { t } = useTranslation()
  return (
    <>
      <h1>{t('privacy.heading')}</h1>
      <p className="mt-3 text-lg text-quiet">{t('privacy.intro')}</p>
      {(['stores', 'host', 'noEmployer'] as const).map((name) => (
        <section key={name} className="mt-8">
          <h2>{t(`privacy.${name}Title`)}</h2>
          <p className="mt-1">{t(`privacy.${name}`)}</p>
        </section>
      ))}
    </>
  )
}
