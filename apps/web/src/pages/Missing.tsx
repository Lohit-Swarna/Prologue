import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { parseRoute, pathTo } from '../routes.ts'

export function Missing() {
  const { t } = useTranslation()
  const { language } = parseRoute(useLocation().pathname)
  return (
    <div className="mx-auto max-w-2xl">
      <h1>{t('missing.heading')}</h1>
      <p className="mt-3">{t('missing.body')}</p>
      <Link className="link mt-2" to={pathTo(language, 'home')}>{t('missing.back')}</Link>
    </div>
  )
}
