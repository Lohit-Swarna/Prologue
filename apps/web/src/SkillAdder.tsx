import { skills } from '@prologue/skills/names'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

/** Finds a skill by any of its names, and adds it. */
export function SkillAdder({ chosen, add }: { chosen: string[]; add: (id: string) => void }) {
  const { t } = useTranslation('profile')
  const id = useId()
  const [typed, setTyped] = useState('')
  const wanted = typed.trim().toLowerCase()
  const starts = (names: string[]) => names.some((n) => n.toLowerCase().replace(/^=/, '').startsWith(wanted))
  const known = wanted ? skills.filter((s) => starts([s.name, ...s.aliases])) : []
  const found = known.filter((s) => !chosen.includes(s.id)).slice(0, 6)
  const pick = (skill: string) => { add(skill); setTyped('') }
  return (
    <div>
      <label htmlFor={id} className="text-sm text-quiet">{t('addSkill')}</label>
      <input id={id} type="text" autoComplete="off" maxLength={40} value={typed} placeholder={t('addSkillHint')} onChange={(e) => setTyped(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) { e.preventDefault(); pick(found[0].id) } }}
        className="mt-1 h-12 w-full rounded-full border border-field bg-sheet px-5 placeholder:text-quiet" />
      {found.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{found.map((s) => <button key={s.id} type="button" className="chip" onClick={() => pick(s.id)}>+ {s.name}</button>)}</div>}
      <p role="status" className="mt-2 text-sm text-quiet empty:hidden">{wanted && !known.length ? t('noSkill') : ''}</p>
    </div>
  )
}
