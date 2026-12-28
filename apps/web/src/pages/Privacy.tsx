import { Suspense, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { withTexts } from '../with-texts.ts'

// Loaded apart, to keep the first page small. These are only in a site that has those parts.
const ConnectionsPrivacy = __EXTRAS__ ? withTexts(() => import('../ConnectionsPrivacy.tsx')) : null
const AiPrivacy = __INTERVIEW_URL__ ? withTexts(() => import('../AiPrivacy.tsx')) : null
const EmailPrivacy = __NEWSLETTER_URL__ ? withTexts(() => import('../EmailPrivacy.tsx')) : null
const never = () => () => undefined

export function Privacy() {
  const { t } = useTranslation()
  // This page is built ahead of time, and that cannot wait for a part that is loaded apart.
  const open = useSyncExternalStore(never, () => true, () => false)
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
      {ConnectionsPrivacy && open && <Suspense fallback={null}><ConnectionsPrivacy /></Suspense>}
      {AiPrivacy && open && <Suspense fallback={null}><AiPrivacy /></Suspense>}
      {EmailPrivacy && open && <Suspense fallback={null}><EmailPrivacy /></Suspense>}
    </div>
  )
}
