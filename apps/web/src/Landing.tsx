import { Suspense, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { Icon, Mascot } from './icons.tsx'
import { send, useSetup } from './profile.ts'
import { parseRoute, pathTo } from './routes.ts'
import { UploadResume } from './UploadResume.tsx'
import { withTexts } from './with-texts.ts'

const ResumeProblem = withTexts(() => import('./ResumeProblem.tsx'))

/** The first screen, for someone whose resume is not here yet. It asks for one thing. */
export function Landing() {
  const { t } = useTranslation()
  const { language } = parseRoute(useLocation().pathname)
  const { value: { step, problem } } = useSetup()
  const reading = step === 'reading'
  const alert = useRef<HTMLDivElement>(null)
  useEffect(() => { if (problem) alert.current?.scrollIntoView({ block: 'nearest' }) }, [problem])
  return (
    <div className="newcomer mx-auto flex min-h-[calc(100dvh-16rem)] max-w-xl flex-col items-center justify-center px-4 text-center">
      <Mascot size={72} mood={reading ? 'thinking' : 'idle'} />
      <h1 className="mt-6">{t('home.heading')}</h1>
      <p className="mt-3 text-lg text-balance text-quiet">{t('home.intro')}</p>
      <div ref={alert} role="alert" className="empty:hidden">
        {step === 'problem' && problem && <p className="mt-6 rounded-[22px] bg-dawn px-5 py-4 text-on-dawn">{problem === 'load' ? t('home.notRead') : <Suspense fallback={t('loading')}><ResumeProblem /></Suspense>}</p>}
      </div>
      <div className="mt-8 flex min-h-14 flex-wrap items-center justify-center gap-3">
        {reading ? <p role="status" className="text-lg">{t('home.reading')}</p>
          : <UploadResume className="button-main min-h-14 px-9 text-lg">{t(step === 'problem' ? 'home.another' : 'home.upload')}</UploadResume>}
        {step === 'problem' && <Link to={pathTo(language, 'profile')} className="button min-h-14" onClick={() => void send({ type: 'typeInstead' })}>{t('home.byHand')}</Link>}
      </div>
      <p className="mt-4 flex items-center gap-2"><Icon name="privacy" />{t('home.private')}</p>
      <p className="text-sm text-quiet">{t('home.formats')}</p>
      <Link to={pathTo(language, 'browse')} className="link mt-8">{t('home.browse')}</Link>
    </div>
  )
}
