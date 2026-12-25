import type { Match } from '@prologue/core'
import { skillName } from '@prologue/skills/names'
import { useTranslation } from 'react-i18next'

export function FitTag({ match }: { match: Match }) {
  const { t } = useTranslation()
  if (match.fit === 'low') return null
  return <span className={`inline-flex items-center rounded-full border px-2.5 text-sm ${match.fit === 'good' ? 'border-ink bg-ink text-invert' : 'border-field'}`}>{t(`match.${match.fit}`)}</span>
}

/** "Matches React, TypeScript. Missing GraphQL." and the other reasons, in words. */
export function FitReasons({ match }: { match: Match }) {
  const { t } = useTranslation()
  const names = (ids: string[]) => ids.map(skillName).join(', ')
  return (
    <section className="mt-6 rounded-[20px] bg-soft p-5">
      <h2 className="font-sans text-base font-semibold tracking-normal">{t(`match.title_${match.fit}`)}</h2>
      <p className="mt-1">
        {match.matching.length > 0 && `${t('match.matches', { skills: names(match.matching) })} `}
        {match.missing.length > 0 && t('match.missing', { skills: names(match.missing) })}
      </p>
      <p className="mt-1 text-quiet">{t(`match.stage_${match.stage}`)}{!match.place && ` ${t('match.place')}`}</p>
    </section>
  )
}
