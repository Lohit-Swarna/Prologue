import { useTranslation } from 'react-i18next'
import { brand } from '../../../../brand.config.ts'

export function Home() {
  const { t } = useTranslation()
  return (
    <>
      <h1>{t('home.heading')}</h1>
      <p className="mt-3 text-lg text-quiet">{t('home.intro')}</p>
      <section className="mt-10 border-t-2 border-ink bg-surface px-4 py-6">
        <h2>{t('home.emptyTitle')}</h2>
        <p className="mt-1">{t('home.emptyBody')}</p>
        <a className="link mt-2" href={brand.repoUrl}>{t('home.source')}</a>
      </section>
    </>
  )
}
