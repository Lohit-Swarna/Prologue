import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'

// Only in a site that has an AI interviewer, and loaded apart, to keep the first page small.
const AiPrivacy = __INTERVIEW_URL__ ? lazy(() => import('../AiPrivacy.tsx')) : null

export function Privacy() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-2xl">
      <h1>{t('privacy.heading')}</h1>
      <p className="mt-3 text-lg text-quiet">{t('privacy.intro')}</p>
      {(['stores', 'cv', 'host', 'noEmployer'] as const).map((name) => (
        <section key={name} className="mt-6 rounded-[28px] bg-soft p-6">
          <h2>{t(`privacy.${name}Title`)}</h2>
          <p className="mt-1">{t(`privacy.${name}`)}</p>
        </section>
      ))}
      {AiPrivacy && <Suspense fallback={null}><AiPrivacy /></Suspense>}
    </div>
  )
}
